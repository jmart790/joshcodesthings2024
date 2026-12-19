import { watch } from 'vue';
import { settings } from './settings';

// Mega Man X sound effects (public/sfx, AAC). Every sound follows a click or
// key press, except the Pong points and the Mosh Man unlock, which happen
// during play the visitor started.
const SOUNDS = {
  shot: '/sfx/shot.m4a', // Reflection Man fires (About)
  'beam-in': '/sfx/beam-in.m4a', // a character beams in (home, About, Mosh Man's stage, the art page)
  'charge-shot': '/sfx/charge-shot.m4a', // choosing a home menu option (Yosh's swing), the art page's paint bursting out
  charge: '/sfx/charge.m4a', // going to another page (Go!, footer and resume links), Pong's START/REMATCH (the welcome popup's Start is silent)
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
// late. Here each file is fetched once, decoded once, and played straight
// from memory. Nothing downloads until it's switched on (both start off on
// every load): the effects when Sound is, each page's song while Music is.
// Then the page isn't sharing its first second with a megabyte of audio.
//
// Browsers only let audio start after the visitor's first tap or key press,
// so the AudioContext is created and resumed then (it's re-resumed on later
// presses too, in case the phone suspended it). Before any press, effects are
// silent, as they were with <audio> (the home intro's sounds on a fresh load).
let context: AudioContext | undefined;
const bytes = new Map<string, Promise<ArrayBuffer | null>>();
const buffers = new Map<string, Promise<AudioBuffer | null>>();

const fetchBytes = (url: string) => {
  let file = bytes.get(url);
  if (!file) {
    file = fetch(url)
      .then((response) => response.arrayBuffer())
      .catch(() => null);
    bytes.set(url, file);
  }
  return file;
};

const decoded = (url: string) => {
  let buffer = buffers.get(url);
  if (!buffer && context) {
    const ctx = context;
    // decodeAudioData takes ownership of the bytes, so decode a copy
    buffer = fetchBytes(url).then((data) => (data ? ctx.decodeAudioData(data.slice(0)) : null)).catch(() => null);
    buffers.set(url, buffer);
  }
  return buffer ?? Promise.resolve(null);
};

const NAMES = Object.keys(SOUNDS) as Sound[];

// the effects, once Sound is on: downloaded right away, decoded once there's
// an AudioContext (the first press)
const loadSounds = () => {
  if (!settings.value.sound) return;
  NAMES.forEach((name) => (context ? decoded(SOUNDS[name]) : fetchBytes(SOUNDS[name])));
};

const unlock = () => {
  if (typeof AudioContext === 'undefined') return; // no Web Audio (tests, very old browsers)
  context ??= new AudioContext();
  void context.resume().then(syncMusic);
  loadSounds();
};

if (typeof window !== 'undefined') {
  // Once the page has loaded, try starting audio without a press: browsers that trust the site
  // (Chrome after repeat visits with sound, a site set to allow autoplay) let
  // it run, so the home song plays as soon as the page opens, behind the
  // welcome popup. Elsewhere it stays suspended until the first press, below.
  // getAutoplayPolicy, where a browser has it, skips the attempt (and its
  // console warning) when it would only be refused.
  window.addEventListener(
    'load',
    () => {
      const nav = navigator as Navigator & { getAutoplayPolicy?: (type: 'audiocontext') => string };
      if (nav.getAutoplayPolicy?.('audiocontext') !== 'disallowed') unlock();
    },
    { once: true }
  );
  for (const type of ['pointerdown', 'touchend', 'keydown']) {
    window.addEventListener(type, unlock, { capture: true, passive: true });
  }
}

/** whether this sound played in the last ms milliseconds */
export const playedWithin = (name: Sound, ms: number) => performance.now() - (lastPlayed.get(name) ?? -Infinity) < ms;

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
    decoded(SOUNDS[name]).then((buffer) => {
      // still downloading (Sound just switched on): skip it rather than play late
      if (!buffer || performance.now() - now > 400) return;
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

// Page music (public/music: AAC that afconvert makes from the WAV masters).
// Each page's song loops while that page is open; pages without one are
// quiet (the jukebox plays its own videos). Its own switch and volume
// (Options > Config), apart from the effects'.
//
// Every song is levelled to -23 LUFS so pages match. For a new master:
//   ffmpeg -i in.wav -af loudnorm=print_format=json -f null -   (read input_i)
//   ffmpeg -i in.wav -af volume=<-23 minus input_i>dB -c:a pcm_s24le level.wav
//   afconvert -f m4af -d aac -b 128000 -s 3 -q 127 level.wav out.m4a
//
// seconds is the master's exact length (afinfo's "valid frames" / 44100), so
// the loop skips the silence the AAC encoder pads onto each end.
// start (optional): where in the loop the song begins, in seconds
type Track = { src: string; seconds: number; start?: number };
const MUSIC: Record<string, Track> = {
  '/': { src: '/music/Timmy%20Returns%202026%20v2.m4a', seconds: 1935360 / 44100 },
  '/password': { src: '/music/Under%20the%20Q%20v2.m4a', seconds: 3984565 / 44100 },
  '/about-josh': { src: '/music/Demons.m4a', seconds: 3078982 / 44100, start: 3078982 / 44100 / 2 },
  '/art-gallery': {
    src: '/music/Theme%20of%20Nico%20Southey%20remix%20v3.m4a',
    seconds: 2352000 / 44100,
    start: 2352000 / 44100 / 2
  },
  '/options': {
    src: '/music/what%20are%20my%20options.m4a',
    seconds: 3078982 / 44100,
    start: 3078982 / 44100 / 2
  },
  '/work-history': { src: '/music/beautiful.m4a', seconds: 1881600 / 44100 },
  '/mystery': { src: '/music/smooth%20sailing.m4a', seconds: 1969116 / 44100 },
  '/personal-projects': { src: '/music/Jungle%20Rules%20v2.m4a', seconds: 1924363 / 44100 },
  '/stage-select': { src: '/music/lessons%20of%20the%20mind.m4a', seconds: 2419200 / 44100 }
};
// afconvert's AAC starts with 2112 frames of encoder priming, which some
// browsers' decoders keep (the buffer comes out longer) and others strip
const PRIMING = 2112 / 44100;
const FADE_S = 0.4;

let wanted: Track | undefined;
let playing: { track: Track; source: AudioBufferSourceNode; gain: GainNode } | undefined;

const musicGain = () => (settings.value.music ? settings.value.musicVolume / 100 : 0);

function syncMusic() {
  const ctx = context;
  if (!ctx) return;
  const track = musicGain() ? wanted : undefined;
  if (playing && playing.track !== track) {
    // fade out the old song rather than cutting it off
    playing.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE_S / 4);
    playing.source.stop(ctx.currentTime + FADE_S);
    playing = undefined;
  }
  if (playing) {
    playing.gain.gain.setTargetAtTime(musicGain(), ctx.currentTime, 0.05); // volume change
    return;
  }
  if (!track || ctx.state !== 'running') return;
  void decoded(track.src).then((buffer) => {
    if (!buffer || playing || wanted !== track || !musicGain() || ctx.state !== 'running') return;
    const offset = buffer.duration - track.seconds >= PRIMING - 0.001 ? PRIMING : 0;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = offset;
    source.loopEnd = offset + track.seconds;
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(musicGain(), ctx.currentTime, FADE_S / 4);
    source.connect(gain).connect(ctx.destination);
    source.start(0, offset + (track.start ?? 0));
    playing = { track, source, gain };
  });
}

/** the song for this page, if it has one (App.vue calls this on every route) */
export const setPageMusic = (path: string) => {
  wanted = MUSIC[path];
  if (wanted && settings.value.music) void fetchBytes(wanted.src); // download now, so it's ready by the first click
  syncMusic();
};

if (typeof window !== 'undefined') {
  watch(() => [settings.value.music, settings.value.musicVolume], syncMusic);
  watch(
    () => settings.value.music,
    (music) => {
      if (music && wanted) void fetchBytes(wanted.src);
    }
  );
  watch(() => settings.value.sound, loadSounds);
  // no music from a background tab
  document.addEventListener('visibilitychange', () => {
    if (!context) return;
    if (document.hidden) void context.suspend();
    else void context.resume().then(syncMusic);
  });
}
