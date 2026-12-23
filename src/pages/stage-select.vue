<template>
  <div class="stage-select" :class="{ 'is-selected': isSelected }">
    <div class="home-button">
      <RetroButton sfx="back" @click="$router.push('/')">&lt; Menu</RetroButton>
    </div>
    <SphereGrid class="sphere-grid" view="inside" :rows="2" :tilt="0" :fit="fitGrid" color="#ffffff40" :line-width="1.6" />
    <div
      class="slider-container"
      :class="{ 'is-in': isSliderIn }"
      @pointerdown="swipeStart"
      @pointerup="swipeEnd"
      @pointercancel="swipeCancel"
    >
      <Slider
        :items="characters"
        :activeIndex="activeIndex"
        :positionOffset="positionOffset"
        :isSelected="isSelected"
        :transitionDuration="transitionDuration"
        :transitionTiming="transitionTiming"
        :showModel="isModelVisible"
      />
    </div>
    <div class="char-name" v-if="isTextVisible">
      <ScrambleText :text="characters[activeIndex].disabled ? DISABLED_CHAR_NAME : characters[activeIndex].name" />
      <span v-if="characters[activeIndex].cleared" class="visually-hidden">, stage cleared</span>
    </div>
    <div class="buttons">
      <RetroButton @click="prev">Prev</RetroButton>
      <RetroButton @click="nextManually">Next</RetroButton>
      <RetroButton class="select-button" sfx="beep" @click="select">{{ isSelected ? 'Deselect' : 'Select' }}</RetroButton>
    </div>
    <!-- Phones only (CSS): the selected card flies out of the ring to the top
         half while the description slides up as a bottom sheet. -->
    <div v-if="isSelected" class="hero-card" aria-hidden="true">
      <img :src="characters[activeIndex].image" alt="" />
      <ClearedCheck v-if="characters[activeIndex].cleared" />
    </div>
    <div class="char-desc">
      <DialogCard
        size="md"
        :isOpen="isSelected"
        :name="characters[activeIndex].disabled ? DISABLED_CHAR_NAME : characters[activeIndex].name"
        :desc="characters[activeIndex].disabled ? DISABLED_CHAR_DESC : characters[activeIndex].desc"
        :is-name-blue="false"
        :is-disabled="characters[activeIndex].disabled"
        @go-to-stage="navToCharPage"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
  import { lessMotion } from '../state/settings';
  import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import SphereGrid from '../components/shared/SphereGrid.vue';
  import Slider from '../components/stage-select/Slider.vue';
  import ClearedCheck from '../components/stage-select/ClearedCheck.vue';
  import ScrambleText from '../components/shared/ScrambleText.vue';
  import DialogCard from '../components/shared/DialogCard.vue';
  import RetroButton from '../components/shared/RetroButton.vue';
  import { characters as allCharacters } from '../constants/characters';
  import { moshmanUnlocked, visitedPages } from '../state/progress';
  import { unlock } from '../state/achievements';
  import { playSfx } from '../state/sfx';

  // Yosh and the cards stand inside the grid sphere, upright (tilt 0), in
  // cells twice as wide as tall (rows 2). The lens bows the longitudes out
  // round them and gathers them toward the poles, which sit 1.1 screen
  // heights above and below the middle, out of sight.
  const fitGrid = (width: number, height: number) => ({
    size: 0.55 * height, // px per radian in the middle; a pole is 2 * size away
    cell: 0.1 * height, // smaller cells, more lines
    x: width / 2,
    y: height / 2
  });

  const route = useRoute();
  const router = useRouter();
  const MOSHMAN_ID = 6;
  // a visited stage's card wears a green check (ClearedCheck.vue)
  const characters = computed(() =>
    allCharacters.map((character) => ({
      ...character,
      cleared: visitedPages.value.includes(character.page),
      ...(character.id === MOSHMAN_ID && { disabled: !moshmanUnlocked.value })
    }))
  );

  const activeIndex = ref(0);
  const isSelected = ref(false);
  const positionOffset = ref(1);
  const isSpinning = ref(false);

  const DEFAULT_TRANSITION_DURATION = 500;
  const SLIDER_IN_DELAY = 100;
  const TEXT_SHOW_DELAY = 1500;
  const MODEL_SHOW_DELAY = 2000;
  const DISABLED_CHAR_DESC = 'Defeat all 5 bots to unlock this secret boss.';
  const DISABLED_CHAR_NAME = '????????';

  const transitionDuration = ref(DEFAULT_TRANSITION_DURATION);

  // The stage select trophy waits for the intro: Yosh's model glitching in
  // (YoshModel.vue, 2s) and the random spin stopping.
  const MODEL_GLITCH_MS = 2000;
  const introDone = ref(false);
  let introTimer = 0;
  watch([introDone, isSpinning], ([done, spinning]) => done && !spinning && unlock('stage-select'));
  onBeforeUnmount(() => clearTimeout(introTimer));

  const transitionTiming = ref('ease');
  const isSliderIn = ref(false);
  const isModelVisible = ref(false);
  const isTextVisible = ref(false);

  const focusCharacterById = (characterId: number) => {
    const characterIndex = characters.value.findIndex((character) => character.id === characterId);
    if (characterIndex === -1) return false;

    activeIndex.value = characterIndex;
    positionOffset.value = 1 - characterIndex;
    return true;
  };

  const prev = () => {
    if (isSpinning.value) return;
    transitionDuration.value = DEFAULT_TRANSITION_DURATION;
    transitionTiming.value = 'ease';
    positionOffset.value += 1;
    activeIndex.value = (activeIndex.value - 1 + characters.value.length) % characters.value.length;
  };

  const next = () => {
    positionOffset.value -= 1;
    activeIndex.value = (activeIndex.value + 1) % characters.value.length;
  };

  const nextManually = () => {
    if (isSpinning.value) return;
    transitionDuration.value = DEFAULT_TRANSITION_DURATION;
    transitionTiming.value = 'ease';
    next();
  };

  // Touch screens: swipe the ring sideways to turn it, like Prev / Next
  // (swipe left = Next). A short or mostly vertical swipe does nothing.
  const SWIPE_PX = 40;
  let swipe: { x: number; y: number } | null = null;
  const swipeStart = (event: PointerEvent) => {
    swipe = event.pointerType === 'mouse' ? null : { x: event.clientX, y: event.clientY };
  };
  const swipeCancel = () => (swipe = null);
  const swipeEnd = (event: PointerEvent) => {
    if (!swipe) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = null;
    if (isSpinning.value || Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy)) return;
    playSfx('cursor'); // the Prev / Next buttons' sound
    if (dx < 0) nextManually();
    else prev();
  };

  const select = () => {
    if (isSpinning.value) return;
    isSelected.value = !isSelected.value;
  };

  const navToCharPage = () => {
    const route = characters.value[activeIndex.value].page;
    router.push(route);
  };

  const spinToRandomCharacter = async () => {
    const rotationAmmount = 2;
    const randomIndex = Math.floor(Math.random() * characters.value.length);
    // less motion: land on the pick without the two fast laps of the ring
    if (lessMotion()) {
      activeIndex.value = randomIndex;
      positionOffset.value = 1 - randomIndex;
      return;
    }
    isSpinning.value = true;
    // Ensure at least 2 full rotations (2 * length) plus the distance to the target
    const currentIdx = activeIndex.value;
    const distance = (randomIndex - currentIdx + characters.value.length) % characters.value.length;
    const totalSteps = characters.value.length * rotationAmmount + distance;

    let step = 0;

    const animateStep = () => {
      if (step >= totalSteps) {
        isSpinning.value = false;
        // Reset to default for manual interaction
        transitionDuration.value = DEFAULT_TRANSITION_DURATION;
        transitionTiming.value = 'ease';
        return;
      }

      // Interactive ease-out curve
      // Start fast (small delay), end slow (large delay)
      const progress = step / totalSteps;
      const delay = 40 + 450 * Math.pow(progress, 5); // Faster start, steeper curve

      // Update transition settings to match the speed of this step
      // Add a small buffer (e.g. 1.2x) to ensure the transition doesn't finish before the next step triggers
      // This prevents micro-stutters where the animation stops briefly
      transitionDuration.value = delay * 1.2;
      transitionTiming.value = 'linear';

      // If this is the last step, use ease-out for a smooth final stop
      if (step === totalSteps - 1) {
        transitionTiming.value = 'ease-out';
        transitionDuration.value = delay; // Let it take the full calculated time (slower)
      }

      next();
      step++;

      setTimeout(animateStep, delay);
    };

    animateStep();
  };

  onMounted(() => {
    const shouldFocusMoshman = route.query.active === 'moshman';

    if (shouldFocusMoshman) {
      focusCharacterById(MOSHMAN_ID);
    } else {
      // Start spinning immediately
      spinToRandomCharacter();
    }

    // less motion: no entrance to wait for, everything is there at once
    if (lessMotion()) {
      isSliderIn.value = isTextVisible.value = isModelVisible.value = introDone.value = true;
      return;
    }

    // Animate in from top (drop-in via transform on .slider-container)
    setTimeout(() => {
      isSliderIn.value = true;
    }, SLIDER_IN_DELAY);

    // Show text after slide animation (100ms delay + 1s transition)
    setTimeout(() => {
      isTextVisible.value = true;
    }, TEXT_SHOW_DELAY);

    // Fade in YoshModel after entry animation (1s duration + buffer)
    setTimeout(() => {
      isModelVisible.value = true;
    }, MODEL_SHOW_DELAY);

    introTimer = window.setTimeout(() => (introDone.value = true), MODEL_SHOW_DELAY + MODEL_GLITCH_MS);
  });
</script>

<style scoped>
  .stage-select {
    --cta-button-font-size: 24px;

    position: relative;
    background-color: #d2d2d2;
    background: radial-gradient(circle, #d2d2d2, #020c29);
    /* clip, not hidden: the sphere-grid overflows (height: 200%), and `hidden`
       leaves a scroll container that the dialog's focus quietly scrolls and
       leaves stuck. `clip` clips identically without a scrollable box. */
    overflow: clip;
  }

  .stage-select :deep(.retro-button) {
    font-size: var(--cta-button-font-size);
  }

  .sphere-grid {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .buttons {
    position: absolute;
    bottom: var(--page-gutter);
    right: var(--page-gutter);
    display: flex;
    align-items: center;
    gap: 1rem;
    z-index: 5;
  }

  .select-button {
    margin-left: 3rem;
  }

  .home-button {
    position: absolute;
    top: var(--page-gutter);
    left: var(--page-gutter);
    z-index: 100;
  }

  .char-name {
    --scramble-font-size: 100px;
    --scramble-letter-spacing: 0.25rem;
    --scramble-text-shadow: -6px 6px black;
    --scramble-stroke-width: 2px;

    position: absolute;
    left: 0;
    bottom: 0;
    /* left matches .home-button's gutter so the page edges line up */
    margin: 1rem 1rem 1rem var(--page-gutter);
    max-width: calc(100vw - var(--page-gutter) - 1rem);
  }

  .char-desc {
    position: absolute;
    right: 7%;
    bottom: 20%;
    z-index: 100;
    height: 550px;
    width: 500px;
    transform: perspective(1000px) rotateY(-40deg) rotateX(0deg);
    transform-origin: center;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* Shorten the card so the description scrolls in its own region (title stays
     on top, Go sits below) instead of running the full card height. */
  .char-desc :deep(.dialog-card) {
    max-height: 360px;
  }

  .slider-container {
    touch-action: pan-y; /* sideways swipes turn the ring (see swipeEnd) */
    width: 100%;
    height: 100dvh;
    text-align: center;
    overflow: hidden;
    position: relative;
    z-index: 2;
    /* drop-in: start above the viewport, slide to rest. Using transform (not
       top) keeps .slider's top free for per-viewport tuning in Slider.vue. */
    transform: translateY(-100dvh);
    transition: transform 1s ease-out;
  }

  .slider-container.is-in {
    transform: translateY(0);
  }

  /* desktop-lg: mirrors --breakpoint-desktop-lg */
  @media (max-width: 1600px) {
    .char-name {
      bottom: calc(3rem + var(--page-gutter)); /* tracks .buttons' bottom */
    }
  }

  /* with the smaller ring in Slider.vue (1500px, not --breakpoint-desktop) */
  @media (max-width: 1500px) {
    .char-name {
      --scramble-font-size: clamp(54px, 7vw, 88px);
      --scramble-letter-spacing: clamp(0.08rem, 0.3vw, 0.2rem);
      --scramble-text-shadow: -4px 4px black;
      --scramble-stroke-width: 1.5px;
    }
  }

  /* tablet: mirrors --breakpoint-tablet */
  @media (max-width: 720px) {
    .stage-select {
      --cta-button-font-size: clamp(14px, 4vw, 20px);
    }

    .buttons {
      gap: 0.5rem;
    }

    .select-button {
      margin-left: 1rem;
    }

    .char-name {
      --scramble-font-size: clamp(40px, 9vw, 58px);
      --scramble-letter-spacing: 0.06rem;
      --scramble-text-shadow: -3px 3px black;
      --scramble-stroke-width: 1px;

      bottom: 4.5rem;
    }
  }

  /* Phones (below 768px): picking a character flies its card out of the ring to
     the top half (.hero-card; the ring copy hides, see SlideItem.vue) and the
     description slides up as a bottom sheet above the buttons. The ring dims
     behind them. 768px and up (tablet) keeps the desktop fly-out + angled card. */
  .hero-card {
    display: none;
  }

  @media (max-width: 767px) {
    .stage-select {
      /* fixed sheet height; the hero card fills the space above it */
      --sheet-height: 38dvh;
      --sheet-bottom: calc(var(--page-gutter) + 3rem);
    }

    /* Prev / Next on the left, Select on the right */
    .buttons {
      left: var(--page-gutter);
    }

    .select-button {
      margin-left: auto;
    }

    .slider-container {
      transition:
        transform 1s ease-out,
        filter 0.4s ease;
    }

    .is-selected .slider-container {
      filter: brightness(0.35) blur(1px);
    }

    /* the name lives in the sheet's header while it's open */
    .is-selected .char-name {
      opacity: 0;
    }

    .hero-card {
      --card-top: var(--below-back);

      display: block;
      position: absolute;
      z-index: 150;
      top: var(--card-top);
      left: 50%;
      /* 4:5 like the ring cards, as tall as the gap above the sheet allows */
      height: calc(100dvh - var(--card-top) - var(--sheet-bottom) - var(--sheet-height) - 1rem);
      aspect-ratio: 4 / 5;
      translate: -50% 0;
      rotate: -4deg; /* the desktop fly-out's tilt */
      padding: 3px;
      background: linear-gradient(135deg, #000 0%, #333 50%, #000 100%);
      clip-path: polygon(0% 0%, 90% 0%, 100% 10%, 100% 100%, 10% 100%, 0% 90%);
      filter: drop-shadow(0 0 18px rgba(9, 255, 0, 0.35));
      animation: hero-fly-out 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
    }

    .hero-card img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
      clip-path: inherit;
    }

    @keyframes hero-fly-out {
      from {
        opacity: 0;
        scale: 0.55;
        translate: -50% 35%;
        rotate: 8deg;
      }
    }

    .char-desc {
      left: var(--page-gutter);
      right: var(--page-gutter);
      bottom: var(--sheet-bottom);
      width: auto;
      height: auto;
      transform: none;
      z-index: 200;
    }

    /* the sheet: full width, fixed height (text scrolls), slides up instead
       of the dialog's grow-in */
    .char-desc :deep(.dialog-card) {
      max-width: 100%;
      width: 100%;
      height: var(--sheet-height);
      max-height: none;
      animation: sheet-up 0.35s ease-out both;
    }

    /* scrollbar track always shown (not only once the typewriter overflows),
       with room under the last line so it scrolls fully clear of the Go row */
    .char-desc :deep(.scrollbar.is-idle) {
      visibility: visible;
    }

    .char-desc :deep(.body) {
      padding-bottom: 1rem;
    }

    @keyframes sheet-up {
      from {
        opacity: 0;
        transform: translateY(40%);
      }
    }
  }

  /* mobile: mirrors --breakpoint-mobile */
  @media (max-width: 480px) {
    .char-name {
      --scramble-font-size: clamp(24px, 9vw, 40px);
      --scramble-letter-spacing: 0.03rem;
      --scramble-text-shadow: -2px 2px black;

      bottom: 4rem;
    }
  }
</style>
