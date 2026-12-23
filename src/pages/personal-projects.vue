<template>
  <div class="personal-projects-page" :class="{ intro, loading }" @wheel="handleWheel">
    <div class="back-button">
      <RetroButton sfx="back" @click="$router.push('/stage-select')">&lt; Back</RetroButton>
    </div>

    <div v-if="!loading" class="content-container">
      <!-- Left Column: Details -->
      <section class="details-column">
        <IndustrialDialog :project="activeProject" />
      </section>

      <!-- Right Column: Navigation Wheel -->
      <ProjectWheel :projects="doubledProjects" :active-index="activeIndex" @select="selectProject" />
    </div>

    <!-- Vignette Overlay -->
    <div class="vignette-overlay"></div>
  </div>
</template>

<script setup lang="ts">
  import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
  import RetroButton from '../components/shared/RetroButton.vue';
  import IndustrialDialog from '../components/personal-projects/IndustrialDialog.vue';
  import ProjectWheel from '../components/personal-projects/ProjectWheel.vue';
  import { projects as rawProjects } from '../data/projects';
  import { unlock } from '../state/achievements';
  import { lessMotion } from '../state/settings';
  import { playSfx } from '../state/sfx';

  const doubledProjects = [...rawProjects, ...rawProjects].map((p, i) => ({ ...p, uniqueId: i }));

  // The opening (styles under .intro). It waits until the backdrop and gear
  // images are decoded (at most LOAD_WAIT_MS), with the site and the wheel and
  // card not yet shown: on a phone, decoding them mid-opening ate most of it.
  // The intro flag drops once the opening is done. Animations off: no opening,
  // no wait.
  const INTRO_MS = 1600;
  const LOAD_WAIT_MS = 1500;
  const loading = ref(!lessMotion());
  const intro = ref(false);
  let introTimer = 0;
  let disposed = false;
  const decode = (src: string) => {
    const img = new Image();
    img.src = src;
    return img.decode().catch(() => {});
  };
  onMounted(async () => {
    if (!loading.value) return;
    await Promise.race([
      Promise.all(['/constructionman_bg.webp', '/gear.webp'].map(decode)),
      new Promise((resolve) => setTimeout(resolve, LOAD_WAIT_MS))
    ]);
    if (disposed) return;
    loading.value = false;
    intro.value = true;
    introTimer = window.setTimeout(() => (intro.value = false), INTRO_MS);
  });
  onUnmounted(() => {
    disposed = true;
    clearTimeout(introTimer);
  });

  const activeIndex = ref(0);

  const activeProject = computed(() => doubledProjects[activeIndex.value]);

  // the wheel lists each project twice; count each one once
  const seenProjects = new Set<number>();
  watch(
    activeIndex,
    (index) => {
      seenProjects.add(index % rawProjects.length);
      if (seenProjects.size === rawProjects.length) unlock('project-manager');
    },
    { immediate: true }
  );

  // a beep as the wheel lands on a new project (scroll, drag, click or keys)
  watch(activeIndex, () => playSfx('beep'));

  function selectProject(index: number) {
    activeIndex.value = index;
  }

  // Wheel Interaction
  let isThrottled = false;
  function handleWheel(event: WheelEvent) {
    if (isThrottled) return;

    isThrottled = true;
    setTimeout(() => {
      isThrottled = false;
    }, 100); // 100ms throttle for responsiveness but stability

    if (event.deltaY > 0) {
      prevProject();
    } else {
      nextProject();
    }
  }

  function nextProject() {
    activeIndex.value = (activeIndex.value + 1) % doubledProjects.length;
  }

  function prevProject() {
    activeIndex.value = (activeIndex.value - 1 + doubledProjects.length) % doubledProjects.length;
  }
</script>

<style scoped>
  .personal-projects-page {
    width: 100vw;
    height: 100dvh;
    background-color: #0b0b0b; /* Dark bg */
    color: white;
    overflow: hidden;
    position: relative;
    font-family: 'Arial', sans-serif;
  }

  /* the construction site, on its own layer so the opening can push in */
  .personal-projects-page::before {
    content: '';
    position: absolute;
    inset: 0;
    background: url('/constructionman_bg.webp') center / cover;
  }

  /* --- The opening: heavy machinery starting up. The camera pushes in on
     the site, the project gear rolls in from the right spinning and lands
     with a jolt, its labels light up top to bottom, then the dialog opens.
     About 1.4s. translate/rotate (not transform) so they stack on the
     wheel's own inline transforms. --- */
  /* hidden until the images are ready (see the script) */
  .loading::before {
    visibility: hidden;
  }

  .intro::before {
    animation: push-in 1.2s var(--ease-out) backwards;
  }

  /* the gear and dialog jolt, inside the page's clip (jolting the whole
     page would flash the body's edge and a scrollbar) */
  .intro .content-container {
    animation: landing-jolt 0.3s ease-out 0.9s;
  }

  .intro :deep(.wheel-container) {
    animation: roll-in 0.9s cubic-bezier(0.34, 1.25, 0.64, 1) 0.1s backwards;
  }

  .intro :deep(.gear-bg),
  .intro :deep(.wheel-rotor) {
    animation: roll-spin 0.9s cubic-bezier(0.34, 1.25, 0.64, 1) 0.1s backwards;
  }

  .intro :deep(.wheel-logo) {
    animation: label-on 0.3s ease-out calc(0.9s + (var(--offset) + 4) * 60ms) backwards;
  }

  .intro :deep(.industrial-dialog-card) {
    animation-delay: 0.8s;
    animation-fill-mode: both;
  }

  @keyframes push-in {
    from {
      scale: 1.08;
    }
  }

  @keyframes landing-jolt {
    25% {
      translate: 0 3px;
    }
    50% {
      translate: 0 -2px;
    }
    75% {
      translate: 0 1px;
    }
  }

  @keyframes roll-in {
    from {
      translate: 60vw 0;
    }
  }

  @keyframes roll-spin {
    from {
      rotate: 200deg;
    }
  }

  @keyframes label-on {
    from {
      opacity: 0;
    }
  }

  .back-button {
    position: absolute;
    top: var(--page-gutter);
    left: var(--page-gutter);
    z-index: 20;
  }

  .details-column {
    padding: 2rem 4rem;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    gap: 1.5rem;
    height: 100%;
  }

  .vignette-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 2; /* Content is 10, Bg is 1 */
    pointer-events: none;
    background: radial-gradient(circle at center, transparent 30%, #000000e0 100%);
  }

  .content-container {
    display: grid;
    grid-template-columns: 1fr 1fr; /* Left takes space, Right is fixed width wheel */
    gap: 2rem;
    height: 100%;
    padding-top: calc(48px + var(--page-gutter)); /* clear the back button (80px on desktop) */
    position: relative; /* Context for absolute wheel */
    z-index: 10; /* Ensure content is above background */
  }

  /* Portrait (tablet + phone): card on top at full width, cog turned 90deg and
     peeking up from the bottom edge (cog geometry lives in ProjectWheel.vue).
     Tablets get it sideways too (up to 1120px wide; the min-height keeps
     sideways phones on the side-by-side layout), where the cog beside the
     card covered it. The query must match PORTRAIT in ProjectWheel.vue,
     which flips the drag axis. */
  @media (orientation: portrait), (max-width: 1120px) and (min-height: 600px) {
    .personal-projects-page {
      /* visible cog strip height; mirror of ProjectWheel's scale/drop math */
      --cog-peek: calc(550px * var(--cog-scale) - var(--cog-drop));
      --cog-scale: 0.8;
      /* center this far below the screen: hub (r 186 * scale = 149) stays hidden,
         selected label (r 318 * scale = 254) sits 30px above the bottom edge */
      --cog-drop: 224px;
    }

    .content-container {
      display: block;
      padding-top: var(--below-back);
    }

    .details-column {
      /* full width between 2rem gutters, matching .back-button's left: 2rem */
      --industrial-card-w: 100%;
      --industrial-card-h: min(780px, 100%);

      height: calc(100% - var(--cog-peek));
      padding: 0 var(--page-gutter) 1rem;
      align-items: center;
    }
  }
</style>
