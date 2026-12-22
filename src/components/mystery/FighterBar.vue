<template>
  <!-- PS1 fighting game style health bar: a skewed portrait, then a gold-framed
       wedge with a straight bottom whose top slopes down from the portrait's
       top inner corner, so its tip ends centered on the portrait (by the
       timer). The right fighter's bar is mirrored. -->
  <div class="fighter" :class="[`fighter--${side}`, `mood-${mood}`]" :style="{ '--segments': segments }">
    <div class="portrait">
      <img :src="face" alt="" aria-hidden="true" />
    </div>
    <div class="meter">
      <div
        class="frame"
        role="meter"
        :aria-label="`${name} health`"
        aria-valuemin="0"
        :aria-valuemax="max"
        :aria-valuenow="health"
      >
        <div ref="track" class="track">
          <!-- the white ghost lags behind the fill, showing the damage taken -->
          <div class="ghost" :style="{ width: percent }"></div>
          <div class="fill" :class="tier" :style="{ width: percent }"></div>
        </div>
      </div>
      <span class="name">{{ name }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, onMounted, ref } from 'vue';

  const props = defineProps<{
    name: string;
    health: number;
    max: number;
    side: 'left' | 'right';
    face: string;
    /** 1 idle, 2 just scored, 3 just got scored on */
    mood: 1 | 2 | 3;
  }>();

  // How many 12px segments (the fill's segment lines) the bar holds, so the
  // stage opening can fill it one segment at a time (mystery.vue)
  const SEGMENT_PX = 12;
  const track = ref<HTMLElement>();
  const segments = ref(24);
  onMounted(() => (segments.value = Math.ceil(track.value!.clientWidth / SEGMENT_PX)));

  const percent = computed(() => `${(props.health / props.max) * 100}%`);
  // full: green; down to 2/3: yellow; 1/3 and below: red
  const tier = computed(() => {
    const ratio = props.health / props.max;
    return ratio > 2 / 3 ? 'green' : ratio > 1 / 3 ? 'yellow' : 'red';
  });
</script>

<style scoped>
  .fighter {
    --portrait: 96px;
    /* the tip's thickness and diagonal cut */
    --tip: 22px;
    --cut: 14px;
    --skew: -14deg;
    --portrait-light: #d4f0ff;
    --portrait-dark: #6fb2f0;
    /* how far the bar tucks under the portrait, so it starts right at the
       portrait's slanted inner edge (the skew pushes the top corner out) */
    --tuck: calc(var(--portrait) * 0.25);
    /* how far the top falls by the tip: tip centered on the portrait */
    --rise: calc(var(--portrait) / 2 - var(--tip) / 2);
    --shape: polygon(0 0, 100% var(--rise), calc(100% - var(--cut)) 100%, 0 100%);

    display: flex;
    /* the bar hangs off the portrait's top inner corner */
    align-items: flex-start;
    min-width: 0;
  }

  .fighter--right {
    --skew: 14deg;
    --portrait-light: #ff8a7a;
    --portrait-dark: #b3263a;

    flex-direction: row-reverse;
  }

  .portrait {
    position: relative;
    z-index: 1;
    flex: none;
    width: var(--portrait);
    aspect-ratio: 1;
    overflow: hidden;
    box-sizing: border-box;
    transform: skewX(var(--skew));
    /* each side's paddle color: blue for Yosh (left), red for Mosh */
    background: linear-gradient(160deg, var(--portrait-light), var(--portrait-dark));
    /* gold bevel like the work history monitors */
    border: 3px solid;
    border-color: #ffe98a #a87400 #a87400 #ffe98a;
    box-shadow:
      0 0 0 2px #000,
      inset 0 0 10px rgba(0, 0, 0, 0.8);
    transition: box-shadow 0.2s;
  }

  .portrait img {
    position: absolute;
    inset: -12%;
    width: 124%;
    height: 124%;
    object-fit: cover;
    transform: skewX(calc(var(--skew) * -1));
  }

  /* scored: gold glow */
  .mood-2 .portrait {
    box-shadow:
      0 0 0 2px #000,
      0 0 14px #ffd84d,
      inset 0 0 10px rgba(0, 0, 0, 0.8);
  }

  /* scored on: shake with a red flash */
  .mood-3 .portrait {
    animation: hurt 0.4s steps(1) backwards;
  }

  .mood-3 .portrait::after {
    content: '';
    position: absolute;
    inset: 0;
    background: rgba(255, 30, 30, 0.35);
    mix-blend-mode: multiply;
  }

  @keyframes hurt {
    0%,
    100% {
      translate: 0;
    }
    20% {
      translate: -4px 0;
    }
    40% {
      translate: 4px 0;
    }
    60% {
      translate: -3px 0;
    }
    80% {
      translate: 2px 0;
    }
  }

  .meter {
    container-type: inline-size;
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 5px;
    min-width: 0;
    margin-left: calc(var(--tuck) * -1);
    /* drop-shadow follows the clipped wedge (box-shadow wouldn't) */
    filter: drop-shadow(2px 3px 0 #000);
  }

  .fighter--right .meter {
    align-items: flex-end;
    margin-left: 0;
    margin-right: calc(var(--tuck) * -1);
  }

  /* chrome gold frame, then the track inset inside it */
  .frame {
    width: 100%;
    height: calc(var(--portrait) / 2 + var(--tip) / 2);
    padding: 3px;
    box-sizing: border-box;
    background: linear-gradient(#fff6c8, #e2ad1c 40%, #8a5c00 75%, #e2ad1c);
    clip-path: var(--shape);
  }

  /* the right bar is the left one mirrored, so it drains toward Mosh */
  .fighter--right .frame {
    scale: -1 1;
  }

  .track {
    position: relative;
    height: 100%;
    overflow: hidden;
    clip-path: var(--shape);
    background: linear-gradient(#3a0a10, #12030a);
  }

  .ghost,
  .fill {
    position: absolute;
    inset-block: 0;
    left: 0;
  }

  .ghost {
    background: linear-gradient(#ffffff, #ffd0c0);
    transition: width 0.6s ease-in 0.45s;
  }

  /* banded shading (bright top, mid, dark base) and segment lines */
  /* Shading: a highlight band along the sloped top, a shadow band along the
     flat bottom, and segment lines. The highlight's gradient runs square to the
     slope and is sized to the whole track, so it stays put as the fill
     shrinks; the top edge sits --rise along it (track width: the .meter
     container minus the frame's padding). */
  .fill {
    --track-w: calc(100cqw - 6px);
    --slope: atan2(var(--rise), var(--track-w));
    --top: calc(var(--rise) * cos(var(--slope)));

    background:
      repeating-linear-gradient(90deg, transparent 0 10px, rgba(0, 0, 0, 0.22) 10px 12px),
      linear-gradient(
        calc(180deg + var(--slope)),
        transparent var(--top),
        var(--hi) var(--top) calc(var(--top) + 6px),
        transparent calc(var(--top) + 6px)
      ),
      linear-gradient(to top, var(--lo) 0 7px, transparent 7px), var(--mid);
    background-size: var(--track-w) 100%;
    transition: width 0.15s steps(3);
  }

  .green {
    --hi: #c8ffae;
    --mid: #3fe05a;
    --lo: #0f8a2a;
  }

  .yellow {
    --hi: #fff7b0;
    --mid: #ffd21f;
    --lo: #b88600;
  }

  .red {
    --hi: #ffb4a6;
    --mid: #ff3b2f;
    --lo: #9c0c0c;

    animation: danger 0.5s step-end infinite;
  }

  @keyframes danger {
    50% {
      filter: brightness(1.7);
    }
  }

  .name {
    padding-inline: calc(var(--tuck) + 6px);
    font:
      italic 10px/1 'Press Start 2P',
      monospace;
    color: #fff;
    letter-spacing: 1px;
    /* shadowed by .meter's drop-shadow */
  }

  /* phones */
  @media (max-width: 767px) {
    .fighter {
      --portrait: 54px;
      --tip: 13px;
      --cut: 9px;
    }

    .name {
      font-size: 10px;
    }
  }
</style>
