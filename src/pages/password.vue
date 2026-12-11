<template>
  <div class="password-page">
    <div class="back-button">
      <RetroButton sfx="back" @click="$router.push('/')">&lt; Back</RetroButton>
    </div>
    <div class="retro-container">
      <RetroTitle class="password-title">Password</RetroTitle>
      <PasswordGridFrame @submit="submitPassword">
        <PasswordGridButton
          v-for="(value, index) in gridState"
          :key="index"
          ref="gridButtons"
          :label="options[value]"
          :is-active="activeIndex === index"
          :status="validationStatus || 'neutral'"
          :style="{ '--delay': 0.6 + index * 0.05 + 's' }"
          @click="toggleCell(index)"
          @focus="activeIndex = index"
          @blur="activeIndex = null"
          @mouseenter="focusCell(index)"
        />

        <template #footer>
          <div class="footer-content">
            <RetroButton
              v-show="isDirty || validationStatus"
              class="footer-btn reset-btn"
              type="button"
              sfx="reset"
              @click="resetGrid"
            >
              RESET
            </RetroButton>
            <RetroButton class="footer-btn enter-btn" type="submit" sfx="none">ENTER</RetroButton>
          </div>
        </template>
      </PasswordGridFrame>
      <p class="hint">Hint: {{ hint }}</p>
      <!-- the cells only change colour on ENTER, so say the result too -->
      <p class="visually-hidden" role="status">
        {{ validationStatus === 'success' ? 'Password accepted' : validationStatus === 'error' ? 'Access denied' : '' }}
      </p>
    </div>
  </div>
</template>

<script setup>
  import { ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue';
  import { useRouter } from 'vue-router';
  import PasswordGridButton from '../components/password/PasswordGridButton.vue';
  import PasswordGridFrame from '../components/password/PasswordGridFrame.vue';
  import RetroButton from '../components/shared/RetroButton.vue';
  import RetroTitle from '../components/shared/RetroTitle.vue';
  import { unlockMoshman } from '../state/progress';
  import { unlock } from '../state/achievements';
  import { playSfx } from '../state/sfx';

  const router = useRouter();

  // Options for the grid cells
  const options = ['?', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'A', 'B', 'X', 'Y', 'L', 'R'];
  const correctPassword = [
    'UP',
    'UP',
    'DOWN',
    'DOWN',
    'LEFT',
    'RIGHT',
    'A',
    'B',
    'A'
  ];

  // One hint per visit, picked at random: where the password comes from
  // (Mortal Kombat 3's "Kool Stuff" code, from the SNES start screen), or one
  // box's answer.
  const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];
  const HINTS = [
    'it opened Kool Stuff in Mortal Kombat 3.',
    ...correctPassword.map((value, index) => `the ${ORDINALS[index]} box is ${value}.`)
  ];
  const hint = HINTS[Math.floor(Math.random() * HINTS.length)];

  const GRID_CELL_COUNT = 9;
  const createEmptyGrid = () => new Array(GRID_CELL_COUNT).fill(0);

  // 3x3 Grid = 9 cells
  const gridState = ref(createEmptyGrid());
  const activeIndex = ref(0); // Start with first valid index
  const gridButtons = ref([]);

  // Form State
  const isDirty = ref(false);
  const validationStatus = ref(null); // null, 'success', 'error'

  // Moving to another box, by mouse or arrow key, sounds like stage select's
  // Prev / Next. Hovering a box focuses it too, so Enter changes the box that's
  // lit. lastCell outlives blur, so leaving the grid and coming back to the
  // same box stays quiet.
  let lastCell = 0;
  watch(activeIndex, (index) => {
    if (index === null || index === lastCell) return;
    lastCell = index;
    playSfx('cursor');
  });

  const focusCell = (index) => gridButtons.value[index]?.$el.focus({ preventScroll: true });

  // Arrow keys move round the 3x3 grid from the lit box, wrapping at the
  // edges (Left from the first box goes to the last)
  const STEPS = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 };
  const onKeydown = (event) => {
    const step = STEPS[event.key];
    if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    focusCell((lastCell + step + GRID_CELL_COUNT) % GRID_CELL_COUNT);
  };
  onMounted(() => document.addEventListener('keydown', onKeydown));
  onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown));

  const toggleCell = (index) => {
    // If we have a validation result (success/error), reset it on interaction so user can try again
    if (validationStatus.value) {
      validationStatus.value = null;
    }

    playSfx('letter');
    isDirty.value = true;
    activeIndex.value = index;
    gridState.value[index] = (gridState.value[index] + 1) % options.length;
  };

  const submitPassword = () => {
    const currentValues = gridState.value.map((i) => options[i]);

    // Check if every value matches
    const isCorrect = currentValues.every((val, index) => val === correctPassword[index]);

    if (isCorrect) {
      playSfx('upgrade');
      validationStatus.value = 'success';
      unlockMoshman();
      unlock('cheat-code');
      setTimeout(() => {
        router.push({ path: '/stage-select', query: { active: 'moshman' } });
      }, 1000);
      console.log('PASSWORD ACCEPTED');
    } else {
      playSfx('denied');
      validationStatus.value = 'error';
      unlock('access-denied');
      console.log('ACCESS DENIED');
    }
  };

  const resetGrid = () => {
    gridState.value = createEmptyGrid(); // Reset to '?' (index 0)
    validationStatus.value = null;
    isDirty.value = false;
    lastCell = 0; // back to the first box with RESET's sound alone
    activeIndex.value = 0;
  };

  onMounted(async () => {
    await nextTick();
    if (gridButtons.value.length > 0) {
      const firstBtn = gridButtons.value[0];
      if (firstBtn && firstBtn.$el) {
        firstBtn.$el.focus();
      }
    }
  });
</script>

<style scoped>
  .password-page {
    --cta-button-font-size: 24px;

    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100dvh;
    color: #fff;
    font-family: monospace;
    padding: 20px;
  }

  .back-button {
    position: absolute;
    top: var(--page-gutter);
    left: var(--page-gutter);
    z-index: 100;
  }

  .retro-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    position: relative;
  }

  /* over the grid's left edge, like the Options title over its panel */
  .password-title {
    align-self: flex-start;
    margin: 0 0 1rem;
  }

  /* a nudge toward the code, for those who were there */
  .hint {
    margin: 1rem 0 0;
    font: 10px/1.6 'Press Start 2P', monospace;
    color: #fff;
    text-align: center;
    text-shadow: 1px 1px 0 #000;
    animation: hint-in 0.5s ease 1.2s backwards; /* after the cells drop in */
  }

  @keyframes hint-in {
    from {
      opacity: 0;
    }
  }

  /* ENTER / RESET only; Back stays the size it is on every page */
  .retro-container :deep(.retro-button) {
    font-size: var(--cta-button-font-size);
  }

  .header {
    font-size: 2rem;
    color: #fff;
    text-shadow: 2px 2px 0 #000;
    margin-bottom: 2rem;
    letter-spacing: 4px;
    text-transform: uppercase;
  }

  /* Animations */
  @keyframes fade-in {
    from {
      opacity: 0;
      transform: scale(0.8);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  /* FOOTER ROW */
  /* Note: The GridFrame component provides the container .grid-footer */

  .footer-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    padding-right: 10px; /* Balance the padding-left from container if needed */
  }

  /* Button Styling */
  .footer-btn {
    margin: 0;
  }

  .reset-btn {
    /* Optional: make it red or distinct? User didn't specify, standard retro button is fine */
  }

  .enter-btn {
    margin-left: auto;
    opacity: 0;
    animation: fade-in 0.5s ease forwards;
    animation-delay: 1.7s; /* 0.6s (frame) + 0.8s (buttons approx) + buffer */
  }

  @media (max-width: 720px) {
    .password-page {
      --cta-button-font-size: clamp(14px, 4vw, 20px);

      padding: 16px;
    }

    .footer-content {
      padding-right: clamp(4px, 1.4vw, 10px);
    }
  }

  @media (max-width: 480px) {
    .password-page {
      padding: 12px;
    }
  }

  @media (max-width: 767px) {
    .password-title {
      /* phones: no room for the big title; it stays as the page's <h1> for
         screen readers (same as App.vue's .visually-hidden) */
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }
</style>
