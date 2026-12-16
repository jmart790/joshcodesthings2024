import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

// settings.ts reads localStorage once at import, so each test gets a fresh copy
const load = async () => {
  vi.resetModules();
  return import('./settings');
};

beforeEach(() => {
  localStorage.clear();
  document.documentElement.className = '';
});

describe('settings', () => {
  it('starts silent (sound and music off), animations and saved trophies on, effects volume 30, music 60, not welcomed', async () => {
    const { settings } = await load();
    expect(settings.value).toEqual({
      sound: false,
      music: false,
      animations: true,
      sfxVolume: 30,
      musicVolume: 60,
      saveTrophies: true,
      welcomed: false
    });
  });

  it('remembers choices and marks <html> when animations are off', async () => {
    const first = await load();
    first.settings.value.animations = false;
    first.settings.value.sfxVolume = 80;
    first.settings.value.music = true;
    await nextTick();
    expect(document.documentElement.classList.contains('no-motion')).toBe(true);
    expect(first.lessMotion()).toBe(true);

    const { settings } = await load();
    expect(settings.value.animations).toBe(false);
    expect(settings.value.sfxVolume).toBe(80);
    expect(settings.value.music).toBe(false); // music and sound start off on every load
  });

  it('ignores bad saved values', async () => {
    localStorage.setItem('jct-settings', JSON.stringify({ sound: 'yes', sfxVolume: 400, welcomed: true }));
    const { settings } = await load();
    expect(settings.value.sound).toBe(false);
    expect(settings.value.sfxVolume).toBe(100);
    expect(settings.value.welcomed).toBe(false); // the popup asks again on every load

    localStorage.setItem('jct-settings', '{oops');
    expect((await load()).settings.value.sound).toBe(false);
  });
});
