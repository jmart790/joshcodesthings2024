<template>
  <button
    type="button"
    class="sound-toggle"
    :class="{ muted: !on }"
    :aria-pressed="!on"
    :aria-label="on ? 'Mute sound' : 'Unmute sound'"
    :title="on ? 'Mute' : 'Unmute'"
    @click="toggle"
  >
    <!-- 12x12 pixel speaker: sound waves when on, an X when muted -->
    <svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
      <path d="M1 4h2v4H1zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5z" />
      <path v-if="!on" d="M7 4h1v1H7zM8 5h1v1H8zM9 6h1v1H9zM10 7h1v1h-1zM10 4h1v1h-1zM9 5h1v1H9zM8 6h1v1H8zM7 7h1v1H7z" />
      <path v-else d="M7 5h1v2H7zM9 3h1v6H9z" />
    </svg>
  </button>
</template>

<script setup lang="ts">
  import { computed } from 'vue';
  import { playSfx } from '../../state/sfx';
  import { settings } from '../../state/settings';

  // the music and effects switches together: on while either plays; a press
  // mutes both, or turns both back on. Unmuting blips, so you hear it's back.
  const on = computed(() => settings.value.sound || settings.value.music);
  const toggle = () => {
    settings.value.sound = settings.value.music = !on.value;
    if (on.value) playSfx('option');
  };
</script>

<style scoped>
  /* a small gold-bevelled key in the top right corner, like the Options
     page's L / R buttons; trophy toasts slide in over it for a moment */
  .sound-toggle {
    position: fixed;
    top: var(--page-gutter);
    right: var(--page-gutter);
    z-index: 900;
    width: 2.5rem;
    height: 2.5rem;
    padding: 0.4rem;
    border: 3px solid;
    border-color: #ffe98a #a87400 #a87400 #ffe98a;
    border-radius: 0.3rem;
    background: #000119;
    color: #fef187;
    cursor: pointer;
  }

  .sound-toggle svg {
    display: block;
    width: 100%;
    height: 100%;
    fill: currentColor;
  }

  .sound-toggle.muted {
    color: #7f93b8;
  }

  .sound-toggle:hover {
    background: #18205a;
  }

  /* phones: a smaller key, so it doesn't crowd the content under it */
  @media (max-width: 767px) {
    .sound-toggle {
      width: 2rem;
      height: 2rem;
      padding: 0.3rem;
      border-width: 2px;
    }
  }

  .sound-toggle:focus-visible {
    outline: 2px solid #ffcc00;
    outline-offset: 2px;
  }
</style>
