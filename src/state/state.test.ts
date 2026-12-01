import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

// Both modules read localStorage once at import, so each test gets fresh copies.
const load = async () => {
  vi.resetModules();
  const progress = await import('./progress');
  const achievements = await import('./achievements');
  return { ...progress, ...achievements };
};

beforeEach(() => localStorage.clear());

describe('Mosh Man unlock', () => {
  it('unlocks after all five stages, not before, and remembers it', async () => {
    const s = await load();
    const [last, ...rest] = [...s.REQUIRED_MOSHMAN_PAGES].reverse();
    for (const page of rest) s.recordVisitedPage(page);
    s.recordVisitedPage('/options'); // not a stage, ignored
    expect(s.isMoshmanUnlocked()).toBe(false);

    s.recordVisitedPage(last);
    s.recordPageAchievements(last);
    await nextTick();
    expect(s.isMoshmanUnlocked()).toBe(true);
    expect(s.unlocked.value['boss-rush']).toBeTruthy();
    expect(s.unlocked.value['secret-level']).toBeTruthy();

    const reloaded = await load();
    expect(reloaded.isMoshmanUnlocked()).toBe(true);
  });

  it('unlocks with the password too', async () => {
    const s = await load();
    s.unlockMoshman();
    await nextTick();
    expect(s.isMoshmanUnlocked()).toBe(true);
    expect(s.unlocked.value['secret-level']).toBeTruthy();
    expect(s.unlocked.value['boss-rush']).toBeUndefined();
  });

  it('survives corrupt storage', async () => {
    localStorage.setItem('jct-progress', '{oops');
    localStorage.setItem('jct-achievements', '{oops');
    const s = await load();
    expect(s.isMoshmanUnlocked()).toBe(false);
    expect(s.unlocked.value).toEqual({});
  });
});

describe('trophies', () => {
  it('toasts each trophy once', async () => {
    const s = await load();
    s.unlock('say-hello');
    s.unlock('say-hello');
    expect(s.toastQueue.value.map((t) => t.id)).toEqual(['say-hello']);
  });

  it('awards platinum once every other trophy is in', async () => {
    const s = await load();
    const others = s.ACHIEVEMENTS.filter((a) => a.id !== 'platinum');
    for (const a of others.slice(0, -1)) s.unlock(a.id);
    expect(s.unlocked.value.platinum).toBeUndefined();
    s.unlock(others.at(-1)!.id);
    expect(s.unlocked.value.platinum).toBeTruthy();
  });

  it('saves trophies only while Save trophies is on', async () => {
    const s = await load();
    const { settings } = await import('./settings');
    s.unlock('say-hello');
    expect(localStorage.getItem('jct-achievements')).toContain('say-hello');

    settings.value.saveTrophies = false;
    await nextTick();
    expect(localStorage.getItem('jct-achievements')).toBeNull();
    s.unlock('hire-me');
    expect(localStorage.getItem('jct-achievements')).toBeNull();
    expect(s.unlocked.value['hire-me']).toBeTruthy(); // still earned this visit

    settings.value.saveTrophies = true;
    await nextTick();
    expect(localStorage.getItem('jct-achievements')).toContain('hire-me');
  });

  it('spots the classic code typed anywhere', async () => {
    const s = await load();
    const code = ['x', 'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'B', 'A'];
    code.slice(0, -1).forEach(s.trackClassicCode);
    expect(s.unlocked.value['old-school']).toBeUndefined();
    s.trackClassicCode('A');
    expect(s.unlocked.value['old-school']).toBeTruthy();
  });
});
