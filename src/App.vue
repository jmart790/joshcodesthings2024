<template>
  <DefaultLayout>
    <router-view />
  </DefaultLayout>
  <SoundToggle />
  <AchievementToast />
</template>

<script setup lang="ts">
import DefaultLayout from './layouts/default.vue'
import AchievementToast from './components/shared/AchievementToast.vue'
import SoundToggle from './components/shared/SoundToggle.vue'
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import { setPageMusic } from './state/sfx'

const route = useRoute()
watch(() => route.path, setPageMusic, { immediate: true })
</script>

<style>
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
}

* {
    box-sizing: border-box;
    -webkit-box-sizing: border-box;
    /* no double-tap zoom (quick taps in Pong, menus and the wheel kept
       zooming the page); pinch zoom still works. On every element rather
       than html, since a scroll box (the art gallery's) starts its own. */
    touch-action: manipulation;
  }

/* the router focuses each new page's <h1>; no ring on a non-interactive heading */
h1[tabindex='-1']:focus {
  outline: none;
}

/* For screen readers and search engines only (the per-page <h1>s): takes no
   space and can't stretch a scroll area */
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}

/* Animations off (Options > Config, defaulting to the system's reduced motion
   setting; src/state/settings.ts sets the class): every intro and loop at its
   end state. Intros land instantly, infinite loops (blinks, marquees) run once
   and stop. ponytail: one blanket rule instead of per-component opt-outs; add
   those only where an end state turns out wrong. */
.no-motion *,
.no-motion *::before,
.no-motion *::after {
  animation-duration: 0.01ms !important;
  animation-delay: 0s !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0.01ms !important;
  transition-delay: 0s !important;
  scroll-behavior: auto !important;
}
</style>
