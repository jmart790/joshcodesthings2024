<script setup lang="ts">
  import { playSfx, type Sound } from '../../state/sfx';

  withDefaults(
    defineProps<{
      disabled?: boolean;
      selected?: boolean;
      small?: boolean;
      /** the click sound: the menu cursor by default, 'back' for Back buttons */
      sfx?: Sound | 'none';
    }>(),
    { sfx: 'cursor' }
  );
</script>

<template>
  <button :disabled="disabled" class="retro-button" :class="{ selected, small }" @click="sfx !== 'none' && playSfx(sfx)">
    <slot />
    <div class="active-border"></div>
  </button>
</template>

<style scoped>
  .retro-button {
    font-family: 'Press Start 2P', cursive, Arial, sans-serif;
    font-size: 24px;
    margin: 10px 0;
    cursor: pointer;
    position: relative;
    outline: none;
    transition: all 0.3s;
    line-height: 1;
    border: none;
    filter: drop-shadow(-4px 4px 2px black);
    background: linear-gradient(to bottom, #02a7f9 0%, #47c2ff 25%, #ccf2fd 50%, #00aaff 100%);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  /* phones and small tablets: same size as the stage select page's buttons
     (mirrors --breakpoint-tablet); pages that size their own buttons win */
  @media (max-width: 720px) {
    .retro-button {
      font-size: clamp(14px, 4vw, 20px);
    }
  }

  .retro-button.small {
    font-size: 14px; /* Maintain pixel look but smaller */
    margin: 0; /* consistent with inline context */
    filter: drop-shadow(-2px 2px 1px black); /* reduced shadow */
  }

  .retro-button:hover:not(:disabled),
  .retro-button.selected:not(:disabled) {
    background: linear-gradient(to bottom, #fe9900 0%, #fe9900 25%, #f9e5bd 50%, #ff9900 100%);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  .retro-button:disabled {
    background: linear-gradient(to bottom, #484645 0%, #7d7b78 25%, #b0aeaa 50%, #3b3a3a 100%);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    cursor: not-allowed;
    filter: drop-shadow(-2px 2px 1px black);
  }

  .active-border {
    position: absolute;
    inset: -6px;
    pointer-events: none;
    display: none;
    z-index: 10;
  }

  .retro-button:focus-visible .active-border,
  .retro-button.selected .active-border {
    display: block;
    /* gold, unless a page sets --bracket on the button (the stage dialogs'
       Go is green); gold again on hover and keyboard focus */
    --c: var(--bracket, #ffcc00);
    background: linear-gradient(var(--c), var(--c)) top left, linear-gradient(var(--c), var(--c)) top left,
      linear-gradient(var(--c), var(--c)) top right, linear-gradient(var(--c), var(--c)) top right,
      linear-gradient(var(--c), var(--c)) bottom right, linear-gradient(var(--c), var(--c)) bottom right,
      linear-gradient(var(--c), var(--c)) bottom left, linear-gradient(var(--c), var(--c)) bottom left;
    background-size: 10px 3px, 3px 10px, 10px 3px, 3px 10px, 10px 3px, 3px 10px, 10px 3px, 3px 10px;
    background-repeat: no-repeat;
    animation: flashBracket 0.2s step-end infinite alternate;
  }

  .retro-button:focus-visible .active-border,
  .retro-button:hover:not(:disabled) .active-border {
    --c: #ffcc00;
  }

  @keyframes flashBracket {
    0%,
    100% {
      opacity: 1;
    }
    50% {
      opacity: 0;
    }
  }
</style>
