<template>
  <!-- Trophy popups: one at a time in the top right, sliding in and out in
       chunky steps. Styled after the home page title: a slanted chrome-framed
       plate filled like the "JoshCodes" lettering, a gold name over white.
       Always rendered, so screen readers hear each one. -->
  <div class="trophy-region" aria-live="polite">
    <Transition name="trophy">
      <div v-if="current" :key="current.id" class="trophy" :class="`tier-${current.tier}`">
        <div class="trophy-frame">
          <div class="trophy-body">
            <div class="trophy-icon">
              <TrophyCup :tier="current.tier" />
            </div>
            <div class="trophy-text">
              <!-- the cup's color shows the tier; screen readers get it in words -->
              <span class="visually-hidden">{{ current.tier }} trophy unlocked:</span>
              <strong class="trophy-title">{{ current.title }}</strong>
              <span class="trophy-desc">{{ current.description }}</span>
            </div>
          </div>
        </div>
        <!-- outside the clipped plate, so it can sit on the corner -->
        <button type="button" class="trophy-close" aria-label="Close trophy popup" @click="close">X</button>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, watch } from 'vue';
  import { ACHIEVEMENTS, toastQueue, toastsHeld, trackClassicCode } from '../../state/achievements';
  import { playSfx } from '../../state/sfx';
  import TrophyCup from './TrophyCup.vue';

  const SHOW_MS = 4000;

  // dev only: ?trophy=<id> pins that trophy's toast on screen, for styling
  const pinned = import.meta.env.DEV
    ? ACHIEVEMENTS.find((a) => a.id === new URLSearchParams(location.search).get('trophy'))
    : undefined;

  // held while a page's intro plays (a toast cut off by navigating comes back)
  const current = computed(() => pinned ?? (toastsHeld.value ? undefined : toastQueue.value[0]));

  // each toast shows for SHOW_MS, then the next one (if any) slides in
  let timer = 0;
  watch(
    current,
    (toast) => {
      clearTimeout(timer);
      if (toast && !pinned) timer = window.setTimeout(() => (toastQueue.value = toastQueue.value.slice(1)), SHOW_MS);
    },
    { immediate: true }
  );

  // the X: slide this one out now (the next, if any, follows as usual)
  const close = () => {
    playSfx('back');
    toastQueue.value = toastQueue.value.slice(1);
  };

  const onKey = (event: KeyboardEvent) => trackClassicCode(event.key);
  onMounted(() => window.addEventListener('keydown', onKey));
  onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKey);
    clearTimeout(timer);
  });
</script>

<style scoped>
  .trophy-region {
    position: fixed;
    top: 1rem;
    right: 1rem;
    z-index: 1000;
    pointer-events: none;
  }

  /* the wrapper carries the glow and the slide; the plate inside is clipped
     (a clip would cut a shadow off) */
  .trophy {
    --tier: #cd7f32;
    --tier-light: #f3b77c;
    --tier-dark: #7a4419;
    /* how far the plate's ends lean, like the title's skew */
    --slant: 18px;
    --plate: polygon(var(--slant) 0, 100% 0, calc(100% - var(--slant)) 100%, 0 100%);

    position: relative; /* for the X (the leave transition sets absolute) */
    width: min(300px, calc(100vw - 2rem));
    filter: drop-shadow(0 0 0.2rem #000) drop-shadow(0 0 1.2rem #1660f37c) drop-shadow(5px 5px 0 rgba(0, 0, 0, 0.6));
  }

  /* a small chrome-rimmed X on the plate's top right corner */
  .trophy-close {
    position: absolute;
    top: -7px;
    right: -5px;
    width: 22px;
    height: 22px;
    padding: 0 0 0 1px; /* the pixel font's X sits a hair left */
    font-family: 'Press Start 2P', monospace;
    font-size: 9px;
    line-height: 1;
    color: #fff;
    background: #000119;
    border: 2px solid #9ca1be;
    box-shadow: 2px 2px 0 rgba(0, 0, 0, 0.6);
    cursor: pointer;
    pointer-events: auto; /* the region lets clicks through */
  }

  /* a 44px tap target round the small button */
  .trophy-close::before {
    content: '';
    position: absolute;
    inset: -11px;
  }

  .trophy-close:hover {
    color: var(--tier-light);
    border-color: var(--tier);
  }

  .trophy-close:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 2px;
  }

  .tier-silver {
    --tier: #c4ccdc;
    --tier-light: #ffffff;
    --tier-dark: #6e7890;
  }

  .tier-gold {
    --tier: #ffd21f;
    --tier-light: #fff6a8;
    --tier-dark: #b88600;
  }

  .tier-platinum {
    --tier: #a8e6ff;
    --tier-light: #ffffff;
    --tier-dark: #4a7fa8;
  }

  /* chrome frame: the title's silver outline gradient */
  .trophy-frame {
    padding: 3px;
    background: linear-gradient(
      178deg,
      #81849d 1%,
      #9e9dbe 10%,
      #9ca1be 20%,
      #646b7c 30%,
      #8b90ad 40%,
      #3b404b 50%,
      #81849d 51%,
      #9e9dbe 55%,
      #9ca1be 60%,
      #646b7c 70%,
      #8b90ad 80%,
      #3b404b 90%
    );
    clip-path: var(--plate);
  }

  .trophy-body {
    position: relative;
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 8px calc(var(--slant) + 6px) 9px calc(var(--slant) + 2px);
    /* the "JoshCodes" lettering's fill: blue fading up to a pale horizon on
       top, a hard line, then deeper blue below (kept dark to the bottom here
       so the description reads), tilted slightly */
    background: linear-gradient(
      177deg,
      #235ba0 1%,
      #4170ac 14%,
      #6388ba 31%,
      #94adcf 39%,
      #bccede 47%,
      #a9bdd8 50%,
      #16529c 50%,
      #1a4f92 75%,
      #2a5d9f 100%
    );
    clip-path: var(--plate);
  }

  .trophy-icon {
    position: relative;
    flex: none;
    width: 38px;
    height: 38px;
    padding: 5px;
    box-sizing: border-box;
    overflow: hidden;
    transform: skewX(-15deg);
    background: #000119;
    border: 2px solid var(--tier-dark);
    box-shadow: inset 0 0 8px rgba(0, 0, 0, 0.9);
  }

  .trophy-icon svg {
    display: block;
    width: 100%;
    height: 100%;
    transform: skewX(15deg);
  }

  /* a glint sweeps across the cup as it arrives */
  .trophy-icon::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(115deg, transparent 35%, rgba(255, 255, 255, 0.75) 50%, transparent 65%);
    translate: -100% 0;
    animation: glint 0.6s ease-in-out 0.75s both;
  }

  @keyframes glint {
    to {
      translate: 100% 0;
    }
  }

  .trophy-text {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    font-family: 'Saira', sans-serif;
    font-style: italic;
  }

  /* gold like the title's "Things.Com", outlined dark so it reads across
     the pale top and the horizon line */
  .trophy-title {
    font-size: 17px;
    font-weight: 900;
    line-height: 1.1;
    letter-spacing: 0.02em;
    background: linear-gradient(180deg, #fef187 10%, #f1d22f 45%, #e39d03 55%, #f4d328 95%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    /* a text-shadow would show through the clipped fill */
    filter: drop-shadow(0 0 1px #000119) drop-shadow(1px 1px 0 #000119);
  }

  .trophy-desc {
    position: relative;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.25;
    color: #fff;
    text-shadow: 1px 1px 0 #000119;
  }

  /* the title's red spike behind the description: a long top edge tapering
     to a point near the left (the title's is 751px wide, tip 86px in), that
     shoots out from the left once the toast lands. z-index -1 puts it under
     the text but over the plate (.trophy-body's clip makes it the stacking
     context). */
  .trophy-desc::before {
    content: '';
    position: absolute;
    z-index: -1;
    top: 50%; /* its top edge runs through the middle of the text */
    left: -10px;
    width: calc(100% + 24px);
    height: calc(50% + 6px);
    background: #940001;
    clip-path: polygon(0 0, 100% 0, 11% 100%);
    transform-origin: left center;
    transform: skewX(-5deg);
    animation: spike-in 0.4s cubic-bezier(0.25, 1, 0.5, 1) 0.75s backwards;
  }

  @keyframes spike-in {
    from {
      transform: skewX(-5deg) scaleX(0);
      opacity: 0;
    }
  }

  /* glides in from off screen right, slowing as it settles; speeds up on
     the way back out */
  .trophy-enter-active {
    transition: translate 0.5s var(--ease-out);
  }

  .trophy-leave-active {
    transition: translate 0.3s cubic-bezier(0.7, 0, 0.84, 0);
  }

  .trophy-enter-from,
  .trophy-leave-to {
    translate: calc(100% + 2rem) 0;
  }

  /* back to back toasts: the old one leaves before the new one arrives */
  .trophy-leave-active {
    position: absolute;
    top: 0;
    right: 0;
  }

  .trophy-enter-active {
    transition-delay: 0.3s;
  }

  /* animations off (Options > Config / the system setting) */
  .no-motion .trophy-enter-active,
  .no-motion .trophy-leave-active {
    transition: opacity 0.2s;
  }

  .no-motion .trophy-enter-from,
  .no-motion .trophy-leave-to {
    translate: none;
    opacity: 0;
  }

  .no-motion .trophy-icon::after {
    display: none;
  }

  .no-motion .trophy-desc::before {
    animation: none;
  }
</style>
