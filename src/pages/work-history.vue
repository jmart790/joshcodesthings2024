<template>
  <div class="work-history-page">
    <section class="slider">
      <template v-for="(yoshImage, index) in yoshImages" :key="`slide-${index}`">
        <WorkHistorySlide
          v-if="index === activeIndex"
          :index="index"
          :yosh-image="yoshImage"
          :history-man-image="historyManImages[index]"
          :yosh-text="yoshDialogue[index]"
          :history-man-text="historyManDialogue[index]"
          :history-man-open="historyManDialogOpen"
          :cutscene="cutscene"
          :speaker="speaker"
        >
          <!-- in the cutscene they sit in the dialog box, so they wait for
               its 1s expand -->
          <SlideMarkers
            :class="{ intro: markersIntro }"
            style="--marker-delay: 1s"
            :years="markerYears"
            :labels="markerLabels"
            :active="activeIndex"
            :cursor="speaker === 'yosh' ? 'first' : 'last'"
            @select="goTo"
          />
        </WorkHistorySlide>
      </template>
    </section>
    <div class="buttons">
      <RetroButton sfx="back" @click="$router.push('/stage-select')">&lt; Back</RetroButton>
      <!-- desktop: both speakers' boxes show at once, so the cursor stays on
           the year's last digit; the markers sit centered in this row -->
      <SlideMarkers
        v-if="!cutscene"
        class="desktop-markers"
        :class="{ intro: markersIntro }"
        :years="markerYears"
        :labels="markerLabels"
        :active="activeIndex"
        cursor="last"
        @select="goTo"
      />
      <RetroButton :disabled="isFirst" @click="prev">Prev</RetroButton>
      <RetroButton :disabled="isLast" @click="next">Next</RetroButton>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
  import RetroButton from '../components/shared/RetroButton.vue';
  import WorkHistorySlide from '../components/work-history/WorkHistorySlide.vue';
  import SlideMarkers from '../components/work-history/SlideMarkers.vue';
  import {
    yoshImages,
    historyManImages,
    yoshDialogue,
    historyManDialogue,
    workHistoryYears
  } from '../data/workHistoryData';
  import { unlock } from '../state/achievements';
  import { lessMotion } from '../state/settings';
  import { playSfx } from '../state/sfx';

  const activeIndex = ref(0);
  const historyManDialogOpen = ref(false);

  // Tablet and below play each slide as a cutscene: one speaker at a time, so
  // Next goes Yosh's line -> History Man's line -> next slide (Prev reverses).
  const CUTSCENE_QUERY = '(max-width: 1024px)';
  const cutscene = ref(false);
  const speaker = ref<'yosh' | 'history'>('yosh');
  const lastIndex = yoshImages.length - 1;

  const isFirst = computed(() => activeIndex.value === 0 && (!cutscene.value || speaker.value === 'yosh'));
  const isLast = computed(() => activeIndex.value === lastIndex && (!cutscene.value || speaker.value === 'history'));

  const next = () => {
    if (cutscene.value && speaker.value === 'yosh') {
      speaker.value = 'history';
      return;
    }
    if (activeIndex.value === lastIndex) return;
    activeIndex.value += 1;
    speaker.value = 'yosh';
  };

  const prev = () => {
    if (cutscene.value && speaker.value === 'history') {
      speaker.value = 'yosh';
      return;
    }
    if (activeIndex.value === 0) return;
    activeIndex.value -= 1;
    // land on the previous slide's last line
    speaker.value = cutscene.value ? 'history' : 'yosh';
  };

  // Markers show the year each job ended (two digits; the current job shows
  // this year), so jobs that started the same year still differ. The summary
  // slide shows Josh's initials.
  const markerYears = yoshImages.map((_, i) => {
    const years = workHistoryYears[i];
    return years ? String(years.end ?? new Date().getFullYear()).slice(-2) : 'JM';
  });
  const markerLabels = yoshImages.map((_, i) => {
    const years = workHistoryYears[i];
    if (!years) return 'Summary';
    const end = years.end ?? 'present';
    return years.start === end ? String(end) : `${years.start} to ${end}`;
  });

  const goTo = (i: number) => {
    playSfx('beep');
    unlock('time-traveler');
    activeIndex.value = i;
    speaker.value = 'yosh';
  };

  // The markers pop in one by one on arrival only; the flag drops once
  // they're in, so later slides (which remount the cutscene's markers) don't
  // replay it. Covers seven markers at SlideMarkers.vue's 80ms stagger after the
  // cutscene's 1s wait.
  const MARKERS_INTRO_MS = 2000;
  const markersIntro = ref(true);
  let markersTimer = 0;
  onMounted(() => (markersTimer = window.setTimeout(() => (markersIntro.value = false), MARKERS_INTRO_MS)));
  onUnmounted(() => clearTimeout(markersTimer));

  let media: MediaQueryList;
  const syncCutscene = () => (cutscene.value = media.matches);
  onMounted(() => {
    media = window.matchMedia(CUTSCENE_QUERY);
    syncCutscene();
    media.addEventListener('change', syncCutscene);
  });
  onUnmounted(() => media?.removeEventListener('change', syncCutscene));

  const delayOpen = () => {
    if (lessMotion()) {
      historyManDialogOpen.value = true;
      return;
    }
    historyManDialogOpen.value = false;
    setTimeout(() => {
      historyManDialogOpen.value = true;
    }, 2000);
  };

  watch(
    () => activeIndex.value,
    (index) => {
      delayOpen();
      if (index === lastIndex) unlock('full-resume');
    },
    { immediate: true }
  );
</script>

<style scoped>
  .work-history-page {
    background-image: url('/historymanstage.webp');
    height: 100dvh;
    background-size: cover;
    background-repeat: no-repeat;
    background-position: top center;
    position: relative;
    overflow: hidden;
  }

  .slider {
    position: relative;
    display: grid;
    width: 90%;
    margin-inline: auto;
    height: 100%;
  }

  .buttons {
    position: absolute;
    bottom: 0;
    right: 0;
    padding: var(--page-gutter);
    width: 100%;
    display: flex;
    gap: 1rem;
    z-index: 50;
  }

  .buttons :first-child {
    margin-right: auto;
  }

  /* centered in the row, level with the buttons */
  .desktop-markers {
    position: absolute;
    top: 50%;
    left: 50%;
    margin: 0;
    translate: -50% -50%;
  }

  /* cutscene mode (see CUTSCENE_QUERY): the slide pads itself to the page gutter */
  @media (max-width: 1024px) {
    .slider {
      width: 100%;
    }
  }

  /* Phones: Back at the top left like the other pages (the slide's box starts
     under it, see WorkHistorySlide.vue); Prev / Next stay bottom right */
  /* stage select's spacing (mirrors --breakpoint-tablet) */
  @media (max-width: 720px) {
    .buttons {
      gap: 0.5rem;
    }
  }

  @media (max-width: 767px) {
    .buttons {
      justify-content: flex-end;
    }

    .buttons :first-child {
      position: fixed;
      top: var(--page-gutter);
      left: var(--page-gutter);
    }
  }
</style>
