<template>
  <svg
    class="trophy-cup"
    :class="locked ? 'locked' : `tier-${tier}`"
    viewBox="0 0 12 12"
    shape-rendering="crispEdges"
    aria-hidden="true"
  >
    <!-- 12x12 pixel cup in a tier's colors (base, a lit left side, a shaded
         right); locked cups are a dark silhouette -->
    <path
      fill="var(--tier)"
      d="M1 0h10v1H1zM0 1h12v2H0zM2 3h8v2H2zM3 5h6v1H3zM4 6h4v1H4zM5 7h2v2H5zM3 9h6v1H3zM2 10h8v1H2z"
    />
    <path fill="#000119" d="M1 1h1v1H1zM10 1h1v1h-1z" />
    <path fill="var(--tier-light)" d="M3 1h1v4H3zM4 6h1v1H4zM3 9h1v1H3z" />
    <path fill="var(--tier-dark)" d="M8 1h1v4H8zM7 6h1v1H7zM6 7h1v2H6zM8 9h1v2H8zM2 10h7v1H2z" />
  </svg>
</template>

<script setup lang="ts">
  import type { Tier } from '../../state/achievements';

  defineProps<{ tier: Tier; locked?: boolean }>();
</script>

<style scoped>
  .trophy-cup {
    display: block;
    width: 100%;
    height: 100%;
  }

  .tier-bronze {
    --tier: #cd7f32;
    --tier-light: #f3b77c;
    --tier-dark: #7a4419;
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

  .locked {
    --tier: #2a3150;
    --tier-light: #343c5e;
    --tier-dark: #1c2240;
  }
</style>
