import { settings } from './settings';

// Mega Man X sound effects (public/sfx, AAC). Every sound follows a click or
// key press, except the Pong points and the Mosh Man unlock, which happen
// during play the visitor started.
const SOUNDS = {
  shot: '/sfx/shot.m4a', // Reflection Man fires (About)
  'beam-in': '/sfx/beam-in.m4a', // a character beams in (home, About, Mosh Man's stage, the art page)
  'charge-shot': '/sfx/charge-shot.m4a', // choosing a home menu option (Yosh's swing), the art page's paint bursting out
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
const lastPlayed = new Map<Sound, number>();

// Web Audio, not <audio> elements: phones (iOS especially) load and decode an
// <audio> element on every play, which made each effect land up to a second
// late. Here each file is fetched once after the page loads, decoded once,
// and played straight from memory.
//
// Browsers only let audio start after the visitor's first tap or key press,
// so the AudioContext is created and resumed then (it's re-resumed on later
// presses too, in case the phone suspended it). Before any press, effects are
// silent, as they were with <audio> (the home intro's sounds on a fresh load).
let context: AudioContext | undefined;
const bytes = new Map<Sound, Promise<ArrayBuffer | null>>();
const buffers = new Map<Sound, Promise<AudioBuffer | null>>();

const fetchBytes = (name: Sound) => {
  let file = bytes.get(name);
  if (!file) {
    file = fetch(SOUNDS[name])
      .then((response) => response.arrayBuffer())
      .catch(() => null);
    bytes.set(name, file);
  }
  return file;
};

const decoded = (name: Sound) => {
  let buffer = buffers.get(name);
  if (!buffer && context) {
    const ctx = context;
    // decodeAudioData takes ownership of the bytes, so decode a copy
    buffer = fetchBytes(name).then((data) => (data ? ctx.decodeAudioData(data.slice(0)) : null)).catch(() => null);
    buffers.set(name, buffer);
  }
  return buffer ?? Promise.resolve(null);
};

const NAMES = Object.keys(SOUNDS) as Sound[];

const unlock = () => {
  if (typeof AudioContext === 'undefined') return; // no Web Audio (tests, very old browsers)
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
  NAMES.forEach(decoded);
};

if (typeof window !== 'undefined') {
  // fetch the files once the page has loaded, so they don't compete with it
  window.addEventListener('load', () => NAMES.forEach(fetchBytes), { once: true });
  for (const type of ['pointerdown', 'touchend', 'keydown']) {
    window.addEventListener(type, unlock, { capture: true, passive: true });
  }
}

export const playSfx = (name: Sound) => {
  if (!settings.value.sound || !settings.value.sfxVolume) return;
  const now = performance.now();
  if (now - (lastPlayed.get(name) ?? -Infinity) < REPEAT_MS) return;
  lastPlayed.set(name, now);

  // During a tap or key press the audio can always start (that press may be
  // the one unlocking it); outside one, only if an earlier press already did.
  const pressing = navigator.userActivation?.isActive ?? true;
  if (!context && pressing) unlock();
  const ctx = context;
  if (!ctx) return;

  const start = () =>
    decoded(name).then((buffer) => {
      if (!buffer) return;
      // a new source each time, so quick repeats overlap instead of cutting off
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      gain.gain.value = settings.value.sfxVolume / 100;
      source.connect(gain).connect(ctx.destination);
      source.start();
    });

  if (ctx.state === 'running') void start();
  else if (pressing) ctx.resume().then(start).catch(() => {});
};
