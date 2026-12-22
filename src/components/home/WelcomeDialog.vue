<template>
  <dialog ref="dialog" class="welcome" aria-labelledby="welcome-title" @close="finish">
    <!-- Every load of the site, before the home page's intro: music, sound,
         motion and saving trophies are part of the experience, so ask first.
         Music and sound start off on every load; the other switches show the
         last visit's choices. Esc or START keeps whatever they say. -->
    <div class="welcome-frame">
      <div class="welcome-body">
        <h2 id="welcome-title" class="welcome-title">Before you start</h2>
        <p class="welcome-text">
          Every page has a dedicated song that I made from scratch, sound effects, animations, and saves the trophies you
          earn in this browser. Switch on the music and sound for the full experience.
        </p>
        <p class="welcome-text">Each page is a stage guarded by an evil bot. Visit a page to defeat its bot.</p>
        <SettingsControls />
        <p class="welcome-note">You can change these any time in Options &gt; Config.</p>
        <p class="welcome-legal">
          A fan-made tribute inspired by Mega Man X. Not affiliated with or endorsed by Capcom. Mega Man X and the sound
          effects borrowed from the games belong to Capcom, used here non-commercially as a homage. The songs are my own.
        </p>
        <form method="dialog" class="welcome-actions">
          <!-- silent: the intro's power-up and the music follow right away -->
          <RetroButton type="submit" sfx="none">Start</RetroButton>
        </form>
      </div>
    </div>
  </dialog>
</template>

<script setup lang="ts">
  import { onMounted, ref } from 'vue';
  import RetroButton from '../shared/RetroButton.vue';
  import SettingsControls from '../shared/SettingsControls.vue';
  import { settings } from '../../state/settings';
  import { holdToasts, holdToastsForIntro } from '../../state/achievements';

  const dialog = ref<HTMLDialogElement>();

  onMounted(() => {
    holdToasts(); // the Press Start trophy waits for the home intro
    dialog.value?.showModal();
  });

  // marking the visitor welcomed swaps this for the home page (index.vue)
  const finish = () => {
    settings.value.welcomed = true;
    holdToastsForIntro();
  };
</script>

<style scoped>
  /* the Options panel's look: a slanted chrome frame round a dark screen */
  .welcome {
    --slant: 24px;
    --shape: polygon(var(--slant) 0, 100% 0, calc(100% - var(--slant)) 100%, 0 100%);

    width: min(560px, calc(100% - 2rem));
    max-height: calc(100dvh - 2rem);
    padding: 0;
    border: 0;
    background: none;
    overflow: visible;
    filter: drop-shadow(0 0 1.2rem #1660f37c);
  }

  /* no dimming: the page's grid background shows round the popup */
  .welcome::backdrop {
    background: none;
  }

  .welcome[open] {
    animation: welcome-in 0.35s var(--ease-out);
  }

  /* slides and grows in rather than fading: a page that starts at opacity 0
     never counts as painted for Largest Contentful Paint, so Lighthouse and
     PageSpeed found nothing to measure on a fresh load */
  @keyframes welcome-in {
    from {
      translate: 0 1.5rem;
      scale: 0.96;
    }
  }

  .welcome-frame {
    padding: 4px;
    background: linear-gradient(178deg, #81849d 1%, #9ca1be 20%, #646b7c 30%, #3b404b 50%, #81849d 51%, #9ca1be 60%, #3b404b 90%);
    clip-path: var(--shape);
  }

  .welcome-body {
    padding: 1.75rem calc(var(--slant) + 1.5rem);
    background:
      repeating-linear-gradient(transparent 0 3px, rgba(0, 0, 0, 0.18) 3px 4px),
      linear-gradient(#0b1647, #000119 70%);
    clip-path: var(--shape);
    color: #fff;
    font-family: 'Saira', sans-serif;
    /* short phones: the screen scrolls inside the frame (the dialog's height
       less the frame's 4px border), so Start stays reachable */
    max-height: calc(100dvh - 2rem - 8px);
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: #9ca1be transparent;
  }

  .welcome-title {
    margin: 0 0 0.75rem;
    font: 16px/1.3 'Press Start 2P', monospace;
    text-transform: uppercase;
    color: #fef187;
    text-shadow: 2px 2px 0 #000119;
  }

  .welcome-text {
    margin: 0 0 1.25rem;
    font-size: 1rem;
    font-weight: 500;
    line-height: 1.5;
    color: #dbe4f5;
  }

  .welcome-note {
    margin: 1.25rem 0 0;
    font-size: 0.9rem;
    font-style: italic;
    color: #b9c6e6;
  }

  /* fine print, quieter than the note */
  .welcome-legal {
    margin: 0.75rem 0 0;
    font-size: 0.75rem;
    line-height: 1.45;
    color: #8f9cbd;
  }

  .welcome-actions {
    display: flex;
    justify-content: flex-end;
    margin-top: 1rem;
  }

  @media (max-width: 767px) {
    .welcome {
      --slant: 12px;
    }

    .welcome-body {
      padding: 1.25rem calc(var(--slant) + 1rem);
    }

    .welcome-title {
      font-size: 12px;
    }
  }
</style>
