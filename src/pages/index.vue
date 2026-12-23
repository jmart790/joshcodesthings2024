<template>
  <div class="container">
    <!-- each load of the site: the background, then the sound/animation
         popup, then the intro (with the visitor's choices) -->
    <WelcomeDialog v-if="!settings.welcomed" />
    <template v-else>
      <!-- who this is, small and quiet like the footer -->
      <!-- an endless ticker: four copies side by side, the track slides one
           copy's width and loops; only the first copy is read out -->
      <div class="home-tagline">
        <div class="tagline-track">
          <p v-for="n in 4" :key="n" class="tagline-item" :aria-hidden="n > 1 || undefined">
            <span class="tagline-part">Joshua Martinez</span>
            <span class="dot" aria-hidden="true">&middot;</span>
            <span class="tagline-part">Senior Front End Developer</span>
            <span class="dot" aria-hidden="true">&middot;</span>
          </p>
        </div>
      </div>
      <GameTitle />
      <div ref="menu" class="menu">
        <RetroButton
          v-for="(item, index) in menuItems"
          :key="index"
          :selected="index === selectedIndex"
          sfx="none"
          @click="clickToRoute(index)"
          @mousemove="selectMenuItem(index)"
          @focus="selectMenuItem(index)"
        >
          {{ item }}
        </RetroButton>
        <img
          v-show="showWave"
          src="/yoshsprites/sprite wave.webp"
          alt=""
          aria-hidden="true"
          class="wave-image"
          :class="`position-${selectedIndex}`"
        />
        <!-- Yosh beams in once the menu has faded in. Every frame of his swing
             (and the wave above) is in the page from the start, stacked, and
             only the current one shows: swapping one img's src mid-swing asked
             the host for each frame again (Netlify revalidates every file), so
             on a first visit the swing never got past its first frame. -->
        <span class="character" :class="`position-${selectedIndex}`" aria-hidden="true">
          <span class="character-beam beam-streak"></span>
          <img
            v-for="n in SWING_FRAMES"
            :key="n"
            :src="`/yoshsprites/sprite ${n}.webp`"
            alt=""
            class="character-image"
            :class="{ 'off-frame': n !== frame }"
          />
        </span>
      </div>

      <!-- a quiet way straight to the Options screen's contact and resume tabs,
           for visitors who'd rather skip the game -->
      <footer class="home-footer">
        <span class="team-up">Let's team up</span>
        <router-link :to="{ path: '/options', query: { tab: 'contact' } }" @click="playSfx('charge')">Contact</router-link>
        <span class="dot" aria-hidden="true">&middot;</span>
        <router-link :to="{ path: '/options', query: { tab: 'resume' } }" @click="playSfx('charge')">Resume</router-link>
      </footer>
    </template>
  </div>
</template>

<script setup lang="ts">
  import { ref, onMounted, onUnmounted, watch } from 'vue';
  import { useRouter } from 'vue-router';
  import GameTitle from '../components/home/GameTitle.vue';
  import RetroButton from '../components/shared/RetroButton.vue';
  import WelcomeDialog from '../components/home/WelcomeDialog.vue';
  import { playSfx } from '../state/sfx';
  import { arrivedBack } from '../router';
  import { lessMotion, settings } from '../state/settings';

  const menuItems = ref<string[]>(['START', 'PASSWORD', 'OPTIONS']);
  const selectedIndex = ref<number>(0);
  const frame = ref<number>(1); // the swing frame showing, 1-7
  const showWave = ref<boolean>(false);

  const router = useRouter();

  // One active item: hovering, the arrow keys and Tab all move the selection
  // (and Yosh with it). If a menu button has keyboard focus, focus follows
  // the selection, so its brackets never show on a second item.
  const menu = ref<HTMLElement>();
  watch(selectedIndex, (index) => {
    playSfx('cursor');
    const buttons = Array.from(menu.value?.querySelectorAll<HTMLElement>('.retro-button') ?? []);
    if (buttons.includes(document.activeElement as HTMLElement)) buttons[index]?.focus();
  });

  const selectMenuItem = (index: number) => {
    selectedIndex.value = index;
  };

  const navigate = (menuItem: string) => {
    const routes: { [key: string]: string } = {
      START: '/stage-select',
      PASSWORD: '/password',
      OPTIONS: '/options'
    };

    return routes[menuItem] || '/';
  };

  // The swing's frames and wave, fetched as the page opens (behind the
  // welcome popup, before the menu's imgs exist): each frame shows for only
  // 100ms, so one still downloading when it's due would never show.
  const SWING_FRAMES = 7;
  const SWING_WAIT_MS = 1500; // a click before they've loaded waits this long at most
  let swingLoaded: Promise<unknown> | undefined;
  const loadSwing = () =>
    (swingLoaded ??= Promise.all(
      [...Array.from({ length: SWING_FRAMES }, (_, i) => `/yoshsprites/sprite ${i + 1}.webp`), '/yoshsprites/sprite wave.webp'].map((src) => {
        const img = new Image();
        img.src = src;
        return img.decode().catch(() => {});
      })
    ));

  // clicks and Enter both land here, so the charge shot plays once either way
  const animateAndNavigate = async (index: number) => {
    playSfx('charge-shot');
    if (lessMotion()) return void router.push(navigate(menuItems.value[index])); // no swing to wait for
    await Promise.race([loadSwing(), new Promise((resolve) => setTimeout(resolve, SWING_WAIT_MS))]);
    const selectedMenuItem = menuItems.value[index];
    const route = navigate(selectedMenuItem);

    // Animation sequence: 1 -> 7 -> 1
    for (let i = 1; i <= SWING_FRAMES; i++) {
      frame.value = i;
      if (i === 6) {
        showWave.value = true;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    // Reset to 1
    frame.value = 1;

    // Wait for wave animation to complete
    await new Promise((resolve) => setTimeout(resolve, 1000));
    showWave.value = false;

    router.push(route);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!settings.value.welcomed) return; // the welcome popup has the keys
    // Enter on a footer link follows the link, not the menu
    if ((event.target as Element).closest?.('a')) return;
    switch (event.key) {
      case 'ArrowUp':
        selectedIndex.value = (selectedIndex.value - 1 + menuItems.value.length) % menuItems.value.length;
        break;
      case 'ArrowDown':
        selectedIndex.value = (selectedIndex.value + 1) % menuItems.value.length;
        break;
      case 'Enter':
        // a focused button's own click handles it (it's the selected item)
        if (!(event.target as Element).closest?.('button')) animateAndNavigate(selectedIndex.value);
        break;
    }
  };

  const clickToRoute = (index: number) => {
    animateAndNavigate(index);
  };

  // The intro's sounds, once the page is showing (after the welcome popup, if
  // any): the back blip as it starts (not when coming back to the menu, which
  // the Back button already sounded), the power-up as the title's gold X locks into place (GameTitle.vue's
  // bar-to-x: 0.8s delay, then its fast-settling curve), and the beam-in as
  // Yosh's beam falls (.menu's --beam-at). With no motion both play at once.
  const INTRO_SOUNDS: [Parameters<typeof playSfx>[0], number][] = [
    ['upgrade', 1100],
    ['beam-in', 2400]
  ];
  let introTimers: number[] = [];
  watch(
    () => settings.value.welcomed,
    (welcomed) => {
      if (!welcomed) return;
      const sounds = arrivedBack() ? INTRO_SOUNDS : [['back', 0] as const, ...INTRO_SOUNDS];
      introTimers = sounds.map(([sound, at]) => window.setTimeout(() => playSfx(sound), lessMotion() ? 0 : at));
    },
    { immediate: true }
  );

  onMounted(() => {
    document.addEventListener('keydown', handleKeyDown);
    loadSwing();
  });

  onUnmounted(() => {
    document.removeEventListener('keydown', handleKeyDown);
    introTimers.forEach(clearTimeout);
  });
</script>

<style scoped>
  .container {
    --container-padding-block: 1rem;
    --cta-button-font-size: 24px;

    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    min-height: 100dvh;
    padding: var(--container-padding-block) 1rem;
    overflow: hidden;
  }

  .menu {
    --character-height: 250px;
    --button-font-size: var(--cta-button-font-size);
    --menu-item-height: var(--button-font-size);
    --menu-row-gap: 20px;
    --character-left: -140%;
    --wave-start: -120%;
    --wave-end: 700%;
    --button-margin-block: 10px;
    --character-glow: 0 0 60px #ffffff9d;
    --menu-margin-top: 0;

    position: relative;
    flex-direction: column;
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-top: var(--menu-margin-top);
    animation: fade-in 0.8s ease-out 1.6s both;
  }

  @keyframes fade-in {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  .menu-item {
    position: relative;
    z-index: 100;
  }

  /* the sprite and wave boxes overlap the buttons (transparent edges); let
     the pointer through so hover works on every row */
  .character,
  .wave-image {
    pointer-events: none;
  }

  .character {
    position: absolute;
    left: var(--character-left);
    height: var(--character-height);
    display: grid; /* the swing's frames stack in one cell, his full height */
    grid-template-rows: 100%;
    transition: transform 0.3s; /* Smooth transition when changing active item */
  }

  .character-image {
    display: block;
    grid-area: 1 / 1;
    height: 100%;
    filter: drop-shadow(var(--character-glow));
    transform-origin: bottom center;
    /* forms out of the beam (src/styles/beam.css); the wrapper's transform
       moves him between rows */
    animation: materialize 0.45s var(--ease-out) calc(var(--beam-at) + 0.18s) backwards;
  }

  .off-frame {
    visibility: hidden;
  }

  /* After the page's own intro (the menu finishes fading in at 2.4s): a
     reddish orange streak falls onto his spot, then narrows away as he forms,
     like the stage beam-ins. */
  .menu {
    --beam-at: 2.4s;
  }

  .character-beam {
    --beam-color: rgba(255, 120, 60, 0.9);
    --beam-glow: rgba(255, 90, 30, 0.8);

    /* a column from above the screen (the container clips it at the top
       edge) down to his feet, so it falls from the top like the stage
       beam-ins, not as a streak his own height appearing over the menu */
    top: -100vh;
    bottom: 4%;
    left: 50%;
    z-index: 1;
    width: 30%;
    animation: beam 0.5s linear var(--beam-at) both;
  }

  @keyframes waveTravel {
    0% {
      left: var(--wave-start);
      height: var(--character-height);
    }
    100% {
      left: var(--wave-end);
      height: calc(var(--character-height) * 2);
    }
  }

  .wave-image {
    position: absolute;
    left: var(--wave-start);
    height: var(--character-height);
    animation: waveTravel 2s linear forwards;
    z-index: 5; /* Ensure it's behind menu items but visible */
  }

  .position-0 {
    transform: translateY(calc(-50% + 0 * (var(--menu-item-height) + var(--menu-row-gap))));
  }

  .position-1 {
    transform: translateY(calc(-50% + 1 * (var(--menu-item-height) + var(--menu-row-gap))));
  }

  .position-2 {
    transform: translateY(calc(-50% + 2 * (var(--menu-item-height) + var(--menu-row-gap))));
  }

  /* one lit item: hovering selects (mousemove), so an item the arrow keys
     moved off while the pointer rests on it goes back to blue */
  .menu :deep(.retro-button:hover:not(.selected)) {
    background: linear-gradient(to bottom, #02a7f9 0%, #47c2ff 25%, #ccf2fd 50%, #00aaff 100%);
    background-clip: text;
    -webkit-background-clip: text;
  }

  .menu :deep(.retro-button) {
    font-size: var(--button-font-size);
    margin-block: var(--button-margin-block);
  }

  .home-footer {
    position: absolute;
    bottom: var(--container-padding-block);
    left: 0;
    right: 0;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 0.5rem 0.75rem;
    padding-inline: 1rem;
    font: 10px/1.6 'Press Start 2P', monospace;
    text-transform: uppercase;
    color: #7f93b8;
    animation: fade-in 0.8s ease-out 1.6s both;
  }

  /* the footer's style, a ticker across the top; inset the same on both
     sides so it stays centered and clear of the sound button (top right) */
  .home-tagline {
    position: absolute;
    top: var(--container-padding-block);
    left: 5rem;
    right: 5rem;
    max-width: 36rem; /* narrower than three copies, so the loop never shows a gap */
    margin-inline: auto;
    overflow: hidden;
    font: 8px/2 'Press Start 2P', monospace;
    text-transform: uppercase;
    mask-image: linear-gradient(to right, transparent, #000 15%, #000 85%, transparent);
    animation: fade-in 0.8s ease-out 1.6s both;
  }

  .tagline-track {
    display: flex;
    width: max-content;
    animation: tagline-scroll 18s linear infinite;
  }

  /* brushed metal letters, like the menu buttons' gradient text: a bright
     band along the top of each letter (the light inner edge) over a
     silver-blue sheen; the 8px letters fill the middle half of the 16px
     line, so the stops sit between 25% and 75%. A
     one-pixel shadow is the menu's, scaled down */
  .tagline-item {
    margin: 0;
    white-space: nowrap;
    --metal: linear-gradient(
      to bottom,
      #ffffff 0 31.25%,
      #c9d6f0 31.25%,
      #eef3ff 45%,
      #8ea2c8 56%,
      #6a7ea6 75%
    );
    background: var(--metal);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    filter: drop-shadow(-1px 1px 0 #000119);
  }

  .tagline-item .dot {
    margin-inline: 0.75rem;
  }

  /* animations off: no ticker, just the name over the role, centered */
  .no-motion .home-tagline {
    left: 3.5rem; /* no fades to leave room for, so it can come closer to the button */
    right: 3.5rem;
    text-align: center;
    mask-image: none;
  }

  .no-motion .tagline-track {
    width: auto;
    animation: none;
  }

  .no-motion .tagline-item {
    margin-inline: auto;
    white-space: normal; /* wraps on the narrowest phones rather than clipping */
  }

  .no-motion .tagline-item[aria-hidden],
  .no-motion .tagline-item .dot {
    display: none;
  }

  /* each line carries its own sheen (on the whole item, the name would take
     the bright top and the role the dark bottom) */
  .no-motion .tagline-part {
    display: block;
    background: var(--metal);
    background-clip: text;
    -webkit-background-clip: text;
  }

  .no-motion .tagline-item {
    background: none;
  }

  @keyframes tagline-scroll {
    to {
      transform: translateX(-25%);
    }
  }

  .home-footer a {
    color: #fef187;
    text-decoration: none;
    text-shadow: 2px 2px 0 #000119;
  }

  .home-footer a:hover {
    color: #fff;
  }

  .home-footer a:focus-visible {
    outline: 2px solid #ffcc00;
    outline-offset: 4px;
  }

  /* desktop: mirrors --breakpoint-desktop */
  @media (max-width: 1200px) {
    .menu {
      --character-height: 190px;
      --menu-row-gap: 18px;
      --character-left: -118%;
      --wave-start: -104%;
      --wave-end: 520%;
      --button-margin-block: 9px;
    }
  }

  /* tablet: mirrors --breakpoint-tablet */
  @media (max-width: 720px) {
    .container {
      --container-padding-block: 1.5rem;
      --cta-button-font-size: clamp(14px, 4vw, 20px);
    }

    .menu {
      --character-height: 135px;
      --menu-row-gap: 16px;
      --character-left: -88%;
      --wave-start: -78%;
      --wave-end: 390%;
      --button-margin-block: 8px;
      --character-glow: 0 0 36px #ffffff9d;
      --menu-margin-top: 0.5rem;
    }
  }

  /* mobile: mirrors --breakpoint-mobile */
  @media (max-width: 480px) {
    .container {
      --cta-button-font-size: 18px;
    }

    /* 44px touch rows: 18px text + 13px margin above and below; the row gap
       (used to place the character) matches the two margins */
    .menu {
      --character-height: 135px;
      --character-left: -92%;
      /* a row is the 18px text plus the button's 1px top and bottom padding */
      --menu-item-height: calc(var(--button-font-size) + 2px);
      --wave-start: -68%;
      --wave-end: 330%;
      --button-margin-block: 13px;
      --menu-row-gap: 26px;
    }

    /* center the character and wave on the START row (they're shifted up by
       half their height, then down a row per selected item) */
    .character,
    .wave-image {
      top: calc(var(--button-margin-block) + var(--menu-item-height) / 2);
    }

    /* stretch each button's tap area over its margins without changing its look
       (the selected brackets still hug the text) */
    .menu :deep(.retro-button)::before {
      content: '';
      position: absolute;
      inset: -13px -16px;
    }
  }

  /* on wide screens under ~760px tall the title's gold X reaches the top center, so the
     tagline moves to the empty top left */
  @media (max-height: 760px) and (min-width: 721px) {
    .home-tagline {
      left: 1rem;
      right: auto;
      width: min(30vw, 22rem);
    }

    /* still clear of the X: the stacked lines sit at the left here */
    .no-motion .home-tagline {
      left: 1rem;
      right: auto;
      width: auto;
      text-align: left;
    }

    .no-motion .tagline-item {
      margin-inline: 0;
    }
  }

  /* short-screen: mirrors --breakpoint-short-screen */
  @media (max-height: 620px) {
    /* no room under the menu: the footer moves to the empty top right */
    .home-footer {
      top: var(--container-padding-block);
      bottom: auto;
      left: auto;
    }

    .menu {
      --character-height: 120px;
      --button-margin-block: 6px;
    }
  }
</style>
