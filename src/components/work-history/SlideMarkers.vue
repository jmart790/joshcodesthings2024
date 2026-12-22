<template>
  <nav class="slide-dots" :class="{ 'cursor-first': cursor === 'first' }" aria-label="Slides">
    <!-- one monitor per slide showing its year; the current one is lit with a
         blinking cursor under a digit (cursor) -->
    <button
      v-for="(year, i) in years"
      :key="i"
      type="button"
      class="slide-dot"
      :class="{ active: i === active }"
      :style="{ '--i': i }"
      :aria-label="labels[i]"
      :aria-current="i === active ? 'step' : undefined"
      @click="emit('select', i)"
    >
      <span class="computer">
        <span class="monitor"><span class="screen">{{ year }}</span></span>
        <span class="case"></span>
      </span>
    </button>
  </nav>
</template>

<script setup lang="ts">
  defineProps<{
    /** two characters per slide (see work-history.vue) */
    years: string[];
    /** each marker's accessible name */
    labels: string[];
    active: number;
    /** which digit the blinking cursor sits under */
    cursor: 'first' | 'last';
  }>();
  const emit = defineEmits<{ (e: 'select', index: number): void }>();
</script>

<style scoped>
  /* Tiny pixel desktop computers, Windows 95 icon style in light gold: a
     CRT sitting on a desktop case, both extruded up and to the right with a
     black pixel outline. The screen shows the job's year; the current
     slide's is on (green, scanlines, blinking cursor) and powers up CRT
     style when its slide opens; the rest are off. */
  .slide-dots {
    display: flex;
    justify-content: center;
    gap: 4px;
    margin-top: 4px;
  }

  .slide-dot {
    padding: 8px 4px; /* finger-sized hit area around the small computer */
    background: none;
    border: 0;
    cursor: pointer;
  }

  /* phones: seven computers fit the row with tighter spacing */
  @media (max-width: 420px) {
    .slide-dots {
      gap: 2px;
    }

    .slide-dot {
      padding-inline: 1px;
    }
  }

  .computer {
    --gold-face: #f3d66a;
    --gold-light: #fff6c8;
    --gold-shade: #c99a1e;
    --gold-dark: #8a6400;
    /* pixel extrusion: the body repeated 1px further up and right, 4 times */
    --extrude:
      1px -1px 0 var(--gold-shade), 2px -2px 0 var(--gold-shade), 3px -3px 0 var(--gold-shade),
      4px -4px 0 var(--gold-dark);

    position: relative;
    display: block;
    width: 44px;
    height: 41px;
    /* a 1px black outline around the whole silhouette */
    filter: drop-shadow(1px 0 0 #000) drop-shadow(-1px 0 0 #000) drop-shadow(0 1px 0 #000)
      drop-shadow(0 -1px 0 #000);
  }

  .monitor {
    position: absolute;
    top: 4px;
    left: 2px;
    box-sizing: border-box;
    width: 36px;
    height: 26px;
    background: var(--gold-face);
    /* beveled trim: lit top left, shaded bottom right */
    border: 3px solid;
    border-color: var(--gold-light) var(--gold-shade) var(--gold-shade) var(--gold-light);
    box-shadow: var(--extrude);
  }

  /* the desktop case under it: a green power light and a floppy slot */
  .case {
    position: absolute;
    bottom: 0;
    left: 0;
    box-sizing: border-box;
    width: 40px;
    height: 10px;
    border: 1px solid;
    border-color: var(--gold-light) var(--gold-shade) var(--gold-shade) var(--gold-light);
    background:
      linear-gradient(#2fbf4a, #2fbf4a) 4px 3px / 4px 2px no-repeat,
      linear-gradient(#3a2a00, #3a2a00) right 5px top 3px / 14px 2px no-repeat,
      var(--gold-face);
    box-shadow: var(--extrude);
  }

  /* the monitor sits in front of the case's top */
  .monitor {
    z-index: 1;
  }

  /* the year (see markerYear); the current one gets a blinking underscore below */
  .screen {
    position: absolute;
    inset: 2px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #0b1f12;
    color: #2a6b37;
    font: 7px/1 'Press Start 2P', monospace;
    outline: 1px solid #5a4100; /* the bezel's inner edge */
  }

  @media (hover: hover) {
    .slide-dot:hover .screen {
      background: #1d5e2a;
      color: #7ee68c;
    }
  }

  .slide-dot:focus-visible .screen {
    background: #1d5e2a;
    color: #7ee68c;
  }

  .slide-dot.active .screen {
    background:
      repeating-linear-gradient(transparent 0 1px, rgba(0, 0, 0, 0.2) 1px 2px),
      #2fbf4a;
    color: #0b1f12;
    box-shadow: 0 0 6px #2fbf4a;
    animation: crt-on 0.35s ease-out both;
  }

  /* blinking underscore under a digit (two 7px glyphs centered, so the
     last one starts at the middle) */
  .slide-dot.active .screen::after {
    content: '';
    position: absolute;
    left: 50%;
    top: calc(50% + 4px);
    width: 6px;
    height: 2px;
    background: currentColor;
    animation: cursor-blink 1s step-end infinite;
  }

  /* cutscene, Yosh's line: under the first digit (History Man's: the last) */
  .slide-dots.cursor-first .slide-dot.active .screen::after {
    left: calc(50% - 7px);
  }

  /* the page's opening (.intro, set by work-history.vue): the computers pop
     in one by one, left to right, and the current one's screen powers on as
     it lands */
  .slide-dots.intro .slide-dot {
    --marker-at: calc(var(--marker-delay, 0.3s) + var(--i) * 80ms);

    animation: marker-in 0.2s steps(4) var(--marker-at) backwards;
  }

  .slide-dots.intro .slide-dot.active .screen {
    animation-delay: calc(var(--marker-at) + 0.2s);
  }

  @keyframes marker-in {
    from {
      opacity: 0;
      transform: translateY(-10px);
    }
  }

  @keyframes crt-on {
    0% {
      transform: scale(1, 0.1);
      filter: brightness(3);
    }
    60% {
      transform: scale(1, 1);
      filter: brightness(1.6);
    }
    100% {
      transform: none;
      filter: none;
    }
  }

  @keyframes cursor-blink {
    50% {
      opacity: 0;
    }
  }
</style>
