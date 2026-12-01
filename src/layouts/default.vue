<template>
  <div class="default-layout">
    <!-- Pages show their title as art, so their <h1> is for screen readers and
         search engines only (set per route in router/index.ts). First in the
         page and absolutely positioned, so it can't stretch a scroll area. -->
    <h1 v-if="$route.meta.heading" class="visually-hidden">{{ $route.meta.heading }}</h1>
    <slot />
  </div>
</template>

<script setup lang="ts"></script>

<style scoped>
  .default-layout {
    min-height: 100dvh;
    width: 100%;
    background-color: #101115;
    background-image: radial-gradient(circle at center, transparent 60%, #000000b1 100%),
      linear-gradient(rgba(19, 202, 58, 0.1) 1px, transparent 1px),
      linear-gradient(90deg, rgba(19, 202, 58, 0.1) 1px, transparent 1px);
    background-size: 100% 100%, 40px 40px, 40px 40px;
    background-position: center;
  }
</style>
