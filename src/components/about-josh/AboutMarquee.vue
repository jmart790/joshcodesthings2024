<template>
  <div class="about-marquee" :class="{ 'about-marquee--waiting': !started }" aria-hidden="true">
    <div class="about-marquee__stage">
      <div
        v-for="(col, ci) in columns"
        :key="ci"
        class="about-marquee__col"
        :class="{ 'about-marquee__col--reverse': col.reverse }"
        :style="{ '--duration': col.duration + 's', '--scroll-distance': '50%' }"
      >
        <div class="about-marquee__track" :ref="(el) => setTrackEl(el as HTMLElement | null, ci)">
          <article v-for="(card, i) in col.cards" :key="i" class="glass-card">
            <div class="glass-card__inner">
              <div class="glass-card__head">
                <img v-if="card.icon" :src="card.icon" alt="" aria-hidden="true" class="glass-card__icon" />
                <h3 class="glass-card__title">{{ card.title }}</h3>
              </div>
              <p class="glass-card__text">{{ card.text }}</p>
            </div>
          </article>
        </div>
      </div>
    </div>
    <div class="about-marquee__fade about-marquee__fade--top"></div>
    <div class="about-marquee__fade about-marquee__fade--bottom"></div>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onBeforeUnmount, onMounted } from 'vue';
  import { lessMotion } from '../../state/settings';

  export interface Slide {
    title: string;
    text: string;
    icon?: string;
  }

  const props = withDefaults(
    defineProps<{
      slides: Slide[];
      columnCount?: number;
      repeat?: number;
      /** false holds the cards off screen (the page waits for its images) */
      started?: boolean;
    }>(),
    {
      slides: () => [],
      started: true,
      columnCount: 5,
      repeat: 3
    }
  );

  // Multiplies the about-me slides per column, rotating the start point and
  // duplicating the run so the vertical scroll loops with no visible seam.
  const columns = computed(() => {
    const base = props.slides;
    if (!base.length) return [];

    return Array.from({ length: props.columnCount }, (_, ci) => {
      const offset = ci % base.length;
      const rotated = [...base.slice(offset), ...base.slice(0, offset)];
      const run = Array.from({ length: props.repeat }, () => rotated).flat();

      return {
        cards: [...run, ...run],
        reverse: ci % 2 === 1,
        // seconds per loop; / 0.75 moves the cards at 75% of the old speed
        duration: (26 + ci * 5) / 0.75
      };
    });
  });

  // The loop animates to translateY(-50%), which normally resolves against
  // the track's *current* height. A hovered card growing to reveal its
  // full text would change that height and throw off every other card's
  // position mid-scroll. So instead we measure each track's natural
  // (unhovered) half-height once and drive the loop off a fixed pixel
  // distance via --scroll-distance, which a single card's hover-expand
  // never touches.
  const trackEls: (HTMLElement | null)[] = [];

  const setTrackEl = (el: HTMLElement | null, ci: number) => {
    trackEls[ci] = el;
  };

  // One loop is half the cards plus one gap: the gap between the two
  // copies belongs to the period too, or the loop hops half a gap as it wraps.
  const loopDistance = (track: HTMLElement) => (track.scrollHeight + parseFloat(getComputedStyle(track).rowGap)) / 2;

  const measureTracks = () => {
    for (const el of trackEls) {
      if (!el) continue;
      el.style.setProperty('--scroll-distance', `${loopDistance(el)}px`);
    }
  };

  // The cards start off screen and drift in at their normal scroll speed,
  // then the loop takes over at the same pace, so the motion is one calm,
  // steady scroll. The track slides inside its (still) column, so the
  // leading edge is always a whole card: upward columns' tracks start just
  // below the screen, downward ones' end just above the column's top.
  // Measured once at mount, before anything moves.
  const ENTER_MARGIN = 40;
  const measureEntrances = () => {
    trackEls.forEach((track, ci) => {
      const col = track?.parentElement;
      if (!track || !col) return;
      const loop = loopDistance(track);
      // the real loop time (the last animation): narrow screens slow it down
      const duration = parseFloat(getComputedStyle(track).animationDuration.split(',').at(-1)!);
      const speed = loop / duration;
      const [from, to] = columns.value[ci].reverse
        ? [-track.scrollHeight, -loop]
        : [window.innerHeight - col.getBoundingClientRect().top + ENTER_MARGIN, 0];
      track.style.setProperty('--enter-from', `${from}px`);
      track.style.setProperty('--enter-to', `${to}px`);
      track.style.setProperty('--enter-duration', `${Math.abs(to - from) / speed}s`);
    });
  };

  onMounted(async () => {
    await nextTick();
    // animations off: the columns scroll by hand (see the styles), from the
    // middle of their repeated cards so there's plenty both ways
    if (lessMotion()) {
      for (const el of trackEls) if (el) el.parentElement!.scrollTop = loopDistance(el);
      return;
    }
    measureTracks();
    measureEntrances();
    window.addEventListener('resize', measureTracks);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('resize', measureTracks);
  });
</script>

<style scoped>
  .about-marquee {
    position: absolute;
    inset: -10%;
    z-index: 1;
    overflow: hidden;
    pointer-events: none;
    perspective: 1400px;
  }

  .about-marquee__stage {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: row;
    gap: 1.25rem;
    padding: 2rem;
    /* preserve-3d is required: flattening the stage breaks the cards'
       backdrop-filter (clipping, flicker, blank frosted cards). */
    transform-style: preserve-3d;
    transform: rotateX(18deg) rotateY(-14deg) rotateZ(9deg) scale(1.15);
  }

  .about-marquee__col {
    flex: 1 0 220px;
    height: 100%;
    overflow: hidden;
    /* Under the preserve-3d tilt, Chrome hit-tests this overflow:hidden column
       ahead of its own cards wherever the plane tilts toward the viewer, so
       hover died on the lower/right cards. Let the track take the pointer. */
    pointer-events: none;
  }

  .about-marquee__track {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    width: 100%;
    pointer-events: auto;
    --loop-duration: var(--duration);

    /* drift in (see measureEntrances), then loop at the same speed */
    animation:
      track-in var(--enter-duration, 0s) linear,
      about-marquee-scroll var(--loop-duration) linear var(--enter-duration, 0s) infinite;
  }

  /* a paused animation's delay doesn't run down, so the drift starts when
     the page says so */
  .about-marquee--waiting .about-marquee__track {
    animation-play-state: paused;
  }

  .about-marquee__track:hover {
    animation-play-state: paused;
  }

  .about-marquee__col--reverse .about-marquee__track {
    animation-direction: normal, reverse;
  }

  /* animations off: the cards hold still and each column scrolls by hand */
  .no-motion .about-marquee__col {
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: #3d7fb8 transparent;
  }

  .no-motion .about-marquee__track {
    animation: none;
  }

  @keyframes track-in {
    from {
      transform: translateY(var(--enter-from, 0px));
    }
    to {
      transform: translateY(var(--enter-to, 0px));
    }
  }

  @keyframes about-marquee-scroll {
    from {
      transform: translateY(0);
    }
    to {
      transform: translateY(calc(-1 * var(--scroll-distance, 50%)));
    }
  }

  /* Mega Man X menu panels: a steel-cyan frame (Reflection Man's colours)
     with chamfered corners around a see-through, scanlined screen. The frame
     is a ring (::before, the outline minus the screen's shape) so the
     background shows through the screen. Clip-path cuts box-shadows, so
     hover brightens the frame instead of glowing. */
  .glass-card {
    --cut: 14px;
    --frame: 2px;
    --shape: polygon(
      var(--cut) 0,
      100% 0,
      100% calc(100% - var(--cut)),
      calc(100% - var(--cut)) 100%,
      0 100%,
      0 var(--cut)
    );

    position: relative;
    flex-shrink: 0;
    width: 100%;
    padding: var(--frame);
    cursor: default;
  }

  .glass-card::before {
    --f: var(--frame);
    --c: calc(var(--cut) + var(--f));

    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
    background: linear-gradient(180deg, #aefeff, #3d7fb8 45%, #1d3f78 55%, #7fd4f5);
    /* outer outline, then the screen's outline: evenodd leaves the ring */
    clip-path: polygon(
      evenodd,
      var(--cut) 0,
      100% 0,
      100% calc(100% - var(--cut)),
      calc(100% - var(--cut)) 100%,
      0 100%,
      0 var(--cut),
      var(--cut) 0,
      var(--c) var(--f),
      var(--f) var(--c),
      var(--f) calc(100% - var(--f)),
      calc(100% - var(--c)) calc(100% - var(--f)),
      calc(100% - var(--f)) calc(100% - var(--c)),
      calc(100% - var(--f)) var(--f),
      var(--c) var(--f)
    );
    pointer-events: none;
    transition: background 0.25s ease;
  }

  .glass-card__inner {
    padding: 1rem 1.15rem;
    clip-path: var(--shape);
    color: #eafcff;
    background:
      repeating-linear-gradient(transparent 0 3px, rgba(0, 0, 0, 0.18) 3px 4px),
      linear-gradient(160deg, rgba(18, 44, 104, 0.35), rgba(2, 6, 25, 0.45) 70%);
    backdrop-filter: blur(5px) saturate(140%);
    -webkit-backdrop-filter: blur(5px) saturate(140%);
    transition: background 0.25s ease;
  }

  .glass-card:hover::before {
    background: linear-gradient(180deg, #ffffff, #aefeff 45%, #4fb8e8 55%, #aefeff);
  }

  .glass-card:hover .glass-card__inner {
    background:
      repeating-linear-gradient(transparent 0 3px, rgba(0, 0, 0, 0.18) 3px 4px),
      linear-gradient(160deg, rgba(6, 16, 44, 0.94), rgba(2, 5, 20, 0.94) 70%);
  }

  /* Safari only (the -apple-system font keyword is WebKit's): its
     backdrop-filter breaks inside the tilted 3D stage, and a hovered card
     (repainted with the new frame and screen colours) went blank. Frost it
     with a denser screen instead of a blur. */
  @supports (font: -apple-system-body) and (-webkit-appearance: none) {
    .glass-card__inner {
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
      background:
        repeating-linear-gradient(transparent 0 3px, rgba(0, 0, 0, 0.18) 3px 4px),
        linear-gradient(160deg, rgba(18, 44, 104, 0.7), rgba(2, 6, 25, 0.78) 70%);
    }
  }

  /* a divider under the title, like a menu header */
  .glass-card__head {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    margin-bottom: 0.6rem;
    padding-bottom: 0.5rem;
    border-bottom: 2px solid rgba(174, 254, 255, 0.35);
  }

  .glass-card__icon {
    width: 28px;
    height: 28px;
    object-fit: contain;
    image-rendering: pixelated;
    filter: drop-shadow(0 0 4px rgba(110, 220, 217, 0.5));
    flex-shrink: 0;
  }

  .glass-card__title {
    margin: 0;
    font-family: 'Press Start 2P', cursive, monospace;
    font-size: 0.72rem;
    line-height: 1.4;
    text-transform: uppercase;
    color: #aefeff;
    text-shadow: 2px 2px 0 #000119;
  }

  .glass-card__text {
    margin: 0;
    font-family: 'Saira', sans-serif;
    font-size: 0.88rem;
    font-weight: 500;
    line-height: 1.55;
    color: rgba(234, 252, 255, 0.85);
  }

  .about-marquee__fade {
    position: absolute;
    inset-inline: 0;
    z-index: 1;
    height: 22%;
    pointer-events: none;
  }

  .about-marquee__fade--top {
    top: 0;
    background: linear-gradient(to bottom, #050510, transparent);
  }

  .about-marquee__fade--bottom {
    bottom: 0;
    background: linear-gradient(to top, #050510, transparent);
  }

  /* Tablet and below: same pixel distance on a smaller, more zoomed-in screen
     reads as faster, so stretch every column's loop. Raise to slow further. */
  @media (max-width: 1024px) {
    .about-marquee__track {
      --loop-duration: calc(var(--duration) * 1.75);
    }
  }

  @media (max-width: 768px) {
    .about-marquee__stage {
      transform: rotateX(16deg) rotateY(-10deg) rotateZ(6deg) scale(1.3);
    }
    .about-marquee__col {
      flex-basis: 150px;
    }
    .glass-card__inner {
      padding: 0.85rem 0.9rem;
    }
    .glass-card__title {
      font-size: 0.6rem;
    }
    .glass-card__text {
      font-size: 0.78rem;
    }
  }

  /* Phones: two wide columns that fill the screen (the rest hide) instead of
     five narrow ones, so cards read as two clear rotating columns and wider
     cards wrap into fewer, shorter lines. Inline padding keeps both columns
     on screen after the tilt. */
  @media (max-width: 480px) {
    .about-marquee__stage {
      padding: 2rem 12%;
      transform: rotateX(14deg) rotateY(-8deg) rotateZ(5deg) scale(1.05);
    }
    .about-marquee__col {
      flex-basis: 0;
    }
    .about-marquee__col:nth-child(n + 3) {
      display: none;
    }
  }
</style>
