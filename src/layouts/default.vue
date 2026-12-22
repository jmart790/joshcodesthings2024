<template>
  <div class="default-layout">
    <!-- Pages show their title as art, so their <h1> is for screen readers and
         search engines only (set per route in router/index.ts). First in the
         page and absolutely positioned, so it can't stretch a scroll area. -->
    <h1 v-if="$route.meta.heading" class="visually-hidden">{{ $route.meta.heading }}</h1>
    <!-- behind the menu pages and Mosh Man's arena: a grid ball turning
         slowly, darker at the edges (the other stage pages paint their own
         scenes, so it's off there) -->
    <template v-if="BACKDROP_PAGES.includes($route.path)">
      <SphereGrid class="backdrop" />
      <div class="backdrop vignette"></div>
    </template>
    <slot />
  </div>
</template>

<script setup lang="ts">
  import SphereGrid from '../components/shared/SphereGrid.vue';

  const BACKDROP_PAGES = ['/', '/options', '/password', '/mystery', '/analyze'];
</script>

<style scoped>
  .default-layout {
    min-height: 100dvh;
    width: 100%;
    background-color: #101115;
    /* the backdrop paints over this fill but under the page */
    isolation: isolate;
  }

  .backdrop {
    position: fixed;
    inset: 0;
    z-index: -1;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }

  .vignette {
    background: radial-gradient(circle at center, transparent 60%, #000000b1 100%);
  }
</style>
