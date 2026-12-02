<template>
  <article class="slide" :class="{ cutscene }">
    <!-- Desktop: both speakers' boxes, angled toward each other -->
    <template v-if="!cutscene">
      <div class="dialog-container">
        <DialogCard is-open name="Yosh" :desc="yoshText" size="sm" is-name-blue />
      </div>
      <div class="dialog-container">
        <DialogCard :is-open="historyManOpen" name="History Man" :desc="historyManText" size="sm" />
      </div>
    </template>
    <!-- Tablet and below: a Mega Man X style cutscene box, one speaker at a time
         (keyed so the typewriter restarts for each line) -->
    <div v-else class="cutscene-box">
      <DialogCard
        :key="speaker"
        is-open
        :name="speaker === 'yosh' ? 'Yosh' : 'History Man'"
        :desc="speaker === 'yosh' ? yoshText : historyManText"
        size="sm"
        :is-name-blue="speaker === 'yosh'"
      />
      <!-- the page's slide markers -->
      <slot />
    </div>
    <picture
      class="slide-image left"
      :class="[`left-${index}`, { speaking: cutscene && speaker === 'yosh', listening: cutscene && speaker !== 'yosh' }]"
    >
      <img :src="yoshImage" alt="" aria-hidden="true" />
    </picture>

    <picture
      class="slide-image right"
      :class="[
        `right-${index}`,
        { speaking: cutscene && speaker === 'history', listening: cutscene && speaker !== 'history' }
      ]"
    >
      <img :src="historyManImage" alt="" aria-hidden="true" />
    </picture>
  </article>
</template>

<script setup lang="ts">
  import DialogCard from '../shared/DialogCard.vue';

  defineProps<{
    index: number;
    yoshImage: string;
    historyManImage: string;
    yoshText: string;
    historyManText: string;
    historyManOpen: boolean;
    /** tablet and below: one cutscene box instead of two side-by-side boxes */
    cutscene?: boolean;
    speaker?: 'yosh' | 'history';
  }>();
</script>

<style scoped>
  .slide {
    display: grid;
    grid-template-columns: 1fr 1fr;
    justify-items: center;
    align-items: flex-end;
    width: 100%;
    height: 100dvh;
    scroll-snap-align: start;
    position: relative;
  }

  .slide-image {
    display: flex;
    animation: fadeInFromLeft ease-in;
    animation-duration: 300ms;
    animation-fill-mode: forwards;
    position: relative;
    height: 100%;
    width: 100%;
    z-index: 11;
    /* decoration only: each covers its whole half of the slide, dialog box
       included, so let the wheel and the scrollbar reach the box */
    pointer-events: none;
  }

  .slide-image.right {
    animation: fadeInFromRight ease-in;
    animation-duration: 300ms;
    animation-fill-mode: forwards;
  }

  @keyframes fadeInFromLeft {
    from {
      opacity: 0;
      transform: translateX(-25%);
      scale: 0.9;
    }
    to {
      opacity: 1;
      transform: translateX(0);
      scale: 1;
    }
  }

  @keyframes fadeInFromRight {
    from {
      opacity: 0;
      transform: translateX(25%);
      scale: 0.9;
    }
    to {
      opacity: 1;
      transform: translateX(0);
      scale: 1;
    }
  }

  .slide-image img {
    position: absolute;
    bottom: 9%;
    width: auto;
    height: 50%;
    z-index: 1000;
  }

  .slide-image.left img {
    height: 50%;
  }
  .slide-image.right img {
    height: 55%;
    bottom: 7%;
    right: 25%;
  }

  .slide-image.left-0 img {
    left: 25%;
    transform: scaleX(-1);
  }
  .slide-image.left-1 img {
    bottom: 10%;
    left: 50%;
  }

  .slide-image.left-2 img {
    bottom: 7%;
    left: 30%;
    transform: scaleX(-1);
  }

  .slide-image.left-3 img {
    bottom: 7%;
    left: 10%;
  }

  .slide-image.left-4 img {
    bottom: 25%;
    left: 30%;
  }
  .slide-image.left-5 img {
    left: 50%;
  }
  .slide-image.left-6 img {
    left: 40%;
    bottom: 25%;
    transform: rotate(-15deg) scale(1.1);
  }
  .slide-image.right-1 img {
    right: 45%;
  }

  .slide-image.right-5 img {
    right: 40%;
  }
  .slide-image.right-6 img {
    right: 15%;
    bottom: 10%;
    transform: scale(0.9);
  }
  .dialog-container {
    position: absolute;
    top: 10%;
    left: 2%;
    transform: perspective(1000px) rotateY(23deg) rotateX(348deg);
  }
  .dialog-container:last-of-type {
    top: 10%;
    left: unset;
    right: 2%;
    transform: perspective(1000px) rotateY(-23deg) rotateX(348deg);
    z-index: 10;
  }

  /* Each box takes at most 43% of the screen, so the two never overlap: at
     their full 650px they ran into each other below about 1420px wide (the
     3D tilt pulls each toward the middle, hence well under half). Narrower
     boxes wrap to more lines and scroll; .slide raises the specificity over
     DialogCard's own size. */
  .slide .dialog-container :deep(.dialog-card.size-sm) {
    max-width: min(650px, 43vw);
  }

  /* --- Cutscene (tablet and below; work-history.vue decides via matchMedia) ---
     One full-width box across the top; the characters stand side by side at
     the bottom, the speaker lit and leaning in, the other dimmed; the page's
     buttons sit under them. */
  .slide.cutscene {
    /* minmax(0, ...) so wide action poses can't stretch the page past the screen */
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    grid-template-areas:
      'box box'
      'left right';
    align-items: end;
    column-gap: 0;
    /* clear the Back / Prev / Next row at the bottom of the page */
    padding: var(--page-gutter) var(--page-gutter) calc(var(--page-gutter) + 3.5rem);
    box-sizing: border-box;
  }

  .cutscene .slide-image {
    height: auto;
    transition:
      filter 0.3s ease,
      translate 0.3s ease;
  }

  .cutscene .slide-image.left {
    grid-area: left;
    justify-content: flex-end;
  }

  .cutscene .slide-image.right {
    grid-area: right;
    justify-content: flex-start;
  }

  /* drop desktop's per-slide absolute placement; keep each pose's flip/tilt */
  .cutscene .slide-image img,
  .cutscene .slide-image.left img,
  .cutscene .slide-image.right img {
    position: static;
    width: auto;
    height: auto;
    max-width: 100%;
    max-height: min(38dvh, 420px);
  }

  /* Slides 5 and 7: Yosh is mid-air, so he floats just under the box. Measured
     up from the bottom like everyone else (not down from the box, which grows
     as it opens): row bottom (100dvh - gutter - 3.5rem) minus the box's final
     bottom (gutter + 32dvh + 1rem gap) minus his height (38dvh). */
  .cutscene .slide-image.left-4,
  .cutscene .slide-image.left-6 {
    margin-bottom: max(0px, 30dvh - 2 * var(--page-gutter) - 4.5rem);
  }

  .cutscene .slide-image.speaking {
    translate: 0 -8px;
  }

  .cutscene .slide-image.listening {
    filter: brightness(0.45) saturate(0.6);
  }

  .cutscene-box {
    grid-area: box;
    align-self: start;
    width: 100%;
    margin-bottom: 1rem;
    /* the box's row is its final height, so the markers under it stay put
       while it expands open */
    display: grid;
    grid-template-rows: 32dvh auto;
    /* minmax(0, ...): the expand animation's 1000px width can't widen the column */
    grid-template-columns: minmax(0, 1fr);
  }

  /* Phones: the box starts under the Back button (top left), and every pose
     stands the same height whatever its shape. Wide poses can't fit half the
     screen at that height, so both figures share the full width, each pinned
     to its own edge; wide poses meet in the middle and the speaker draws on
     top. History Man's art has ~22% empty space above him, so his images are
     taller to match. */
  @media (max-width: 767px) {
    .slide.cutscene {
      --char-h: min(24dvh, 52vw);

      grid-template-areas:
        'box box'
        'chars chars';
      padding-top: var(--below-back);
    }

    .cutscene .slide-image.left {
      grid-area: chars;
      justify-content: flex-start;
    }

    .cutscene .slide-image.right {
      grid-area: chars;
      justify-content: flex-end;
    }

    .cutscene .slide-image.speaking {
      z-index: 12;
    }

    .cutscene .slide-image img,
    .cutscene .slide-image.left img,
    .cutscene .slide-image.right img {
      flex: none;
      max-width: none;
      max-height: none;
      height: var(--char-h);
    }

    .cutscene .slide-image.right img {
      height: calc(var(--char-h) * 1.28);
    }

    /* Yosh on the ground (not the mid-air slides 5 and 7): a little bigger, and
       lifted so his feet line up with History Man's, whose art has ~12% empty
       space under his feet vs Yosh's ~4% */
    .cutscene .slide-image.left:not(.left-4):not(.left-6) {
      margin-bottom: calc(var(--char-h) * 0.075);
    }

    .cutscene .slide-image.left:not(.left-4):not(.left-6) img {
      height: calc(var(--char-h) * 1.1);
    }

    /* Slides 3, 4 and 7 have wide poses that crowd each other: let both
       figures out into the side gutters, stopping 4px short of the screen edge */
    .cutscene :is(.left-2, .left-3, .left-6, .right-2, .right-3, .right-6) {
      /* stretch over the negative margins */
      width: auto;
      justify-self: stretch;
      margin-inline: calc(4px - var(--page-gutter));
    }

    /* the last pose has less empty space above him */
    .cutscene .slide-image.right-6 img {
      height: calc(var(--char-h) * 1.11);
    }
  }

  /* beats DialogCard's .size-sm caps (650px wide, 350px tall) */
  .cutscene-box :deep(.dialog-card.size-sm) {
    /* full width; a cap, since DialogCard's expand animation sizes it to 1000px */
    max-width: 100%;
    width: 100%;
    max-height: 32dvh;
  }
</style>
