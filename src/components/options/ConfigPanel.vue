<template>
  <div class="config">
    <h2 class="config-title">Config</h2>
    <p class="config-text">Sound and motion, saved for your next visit.</p>
    <SettingsControls volume />
  </div>
</template>

<script setup lang="ts">
  import SettingsControls from '../shared/SettingsControls.vue';
</script>

<style scoped>
  .config {
    max-width: 34rem;
  }

  .config-title {
    margin: 0 0 0.5rem;
    font: 14px/1.3 'Press Start 2P', monospace;
    text-transform: uppercase;
    color: #fef187;
    text-shadow: 2px 2px 0 var(--navy);
  }

  .config-text {
    margin: 0 0 1.5rem;
    font-weight: 500;
    color: #b9c6e6;
  }
</style>
