<template>
  <svg ref="svg" class="paint-svg" :class="{ 'paint-svg--fade': FADE }" viewBox="0 0 1025 437" fill="none" xmlns="http://www.w3.org/2000/svg">
    <g clip-path="url(#strokeClip)">
      <!-- Brush passes back and forth across the page from its start, each a
           little wider than the last, so from afar the paint is a wedge
           widening to the bottom, each overlapping the one before (no gaps at
           the turns). A pass is a filled shape (built in the script): wobbly
           edges, ends that break up into tapering bristle strands, and thin
           light and dark streaks along it like a brush's texture. Its darker
           rim shows where it lies over the pass before, so they read as
           layers of paint. Drawn by scroll: each is revealed by a mask, a
           thick line along it whose dash the script slides in. No SVG filter:
           re-running one on this big shape every frame of the draw made it
           choppy on phones. -->
      <g v-for="(pass, i) in PASSES" :key="i" :mask="FADE ? undefined : `url(#pass-reveal-${i})`">
        <path :d="pass.outline" fill="deeppink" stroke="#c8106f" stroke-width="4" stroke-linejoin="round" />
        <path
          v-for="streak in pass.streaks"
          :key="streak.d"
          :d="streak.d"
          :stroke="streak.color"
          :stroke-width="streak.width"
          :opacity="streak.opacity"
          stroke-linecap="round"
        />
      </g>
    </g>
    <defs>
      <!-- top is open so the first pass isn't sliced; the bottom edge is the seam
           with the paint drips below -->
      <clipPath id="strokeClip">
        <rect x="-300" y="-300" width="1700" height="737" />
      </clipPath>
      <!-- the default mask region (each pass's own box, plus 10%): Safari
           redraws every mask offscreen on each frame of the draw, and a
           region the size of the whole stroke made that choppy -->
      <mask v-for="(pass, i) in FADE ? [] : PASSES" :id="`pass-reveal-${i}`" :key="i">
        <path
          :ref="(el) => (reveals[i] = el as SVGPathElement)"
          class="reveal"
          :d="pass.reveal"
          stroke="#fff"
          :stroke-width="pass.width * 1.3 + 40"
          pathLength="1"
        />
      </mask>
    </defs>
  </svg>
</template>

<script setup lang="ts">
  import { onBeforeUnmount, onMounted, ref } from 'vue';
  import { lessMotion } from '../../state/settings';

  // The passes, from the start at (277.5, 118) out, each reaching further
  // both ways than the last (the wedge's slanted sides: the turns step left
  // on screen and right until they leave it), the last running along the
  // bottom into the paint drips (same deeppink) past both sides. Each sags
  // slightly, like a brush's arc. Keep the start at (277.5, 118):
  // art-gallery.vue's portrait layout places it from there. Only about
  // x 190-740 of the SVG shows on a portrait tablet (-130 to 890 on desktop).
  const START_AT: Point = [277.5, 118];
  const TURNS: [x: number, y: number, width: number][] = [
    [600, 100, 50],
    [240, 160, 65],
    [760, 150, 80],
    [190, 225, 100],
    [930, 215, 120],
    [110, 300, 140],
    [1150, 320, 160],
    [-200, 450, 210]
  ];
  const SAG = 15;

  type Point = [number, number];
  // the same "random" brush on every visit
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const path = (points: Point[]) => 'M' + points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');

  // A pass's own frame: `along` from its start (0) to end (length), past
  // either end in a straight line; `across` its width, + to the right of its
  // direction. Maps onto the pass's curve in the SVG.
  function frameOf(from: Point, to: Point) {
    const control: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + SAG];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const at = (t: number): Point => [
      (1 - t) ** 2 * from[0] + 2 * (1 - t) * t * control[0] + t ** 2 * to[0],
      (1 - t) ** 2 * from[1] + 2 * (1 - t) * t * control[1] + t ** 2 * to[1]
    ];
    const tangent = (t: number): Point => {
      const dx = 2 * (1 - t) * (control[0] - from[0]) + 2 * t * (to[0] - control[0]);
      const dy = 2 * (1 - t) * (control[1] - from[1]) + 2 * t * (to[1] - control[1]);
      const size = Math.hypot(dx, dy);
      return [dx / size, dy / size];
    };
    const point = (along: number, across: number): Point => {
      const t = Math.min(1, Math.max(0, along / length));
      const [tx, ty] = tangent(t);
      const [x, y] = at(t);
      const past = along - t * length; // beyond an end: carry straight on
      return [x + tx * past - ty * across, y + ty * past + tx * across];
    };
    return { length, point };
  }

  // An end breaking up into bristle strands: the paint's edge recedes a
  // little between strands, and each strand runs out an uneven length
  // (mostly short, a few long) and tapers to a thin tip. `out`: +1 past the
  // end, -1 back past the start. From one edge (across -width/2) to the other.
  function brushEnd(edge: number, out: number, width: number, from: number, to: number) {
    const strands = Math.round(width / 9) + 4;
    const step = (to - from) / strands;
    const points: [along: number, across: number][] = [[edge, from]];
    for (let i = 0; i < strands; i++) {
      const middle = from + step * (i + 0.5);
      const reach = width * (0.04 + random() ** 1.6 * 0.6);
      const tip = step * 0.12;
      points.push([edge + out * reach, middle - tip], [edge + out * reach, middle + tip]);
      if (i < strands - 1) points.push([edge - out * random() * width * 0.12, from + step * (i + 1)]);
    }
    points.push([edge, to]);
    return points;
  }

  let from = START_AT;
  const PASSES = TURNS.map(([x, y, width]) => {
    const frame = frameOf(from, [x, y]);
    from = [x, y];
    const { length, point } = frame;
    const half = width / 2;
    // edges wobble gently (two slow waves), like a brush's uneven pressure
    const SAMPLES = 24;
    const edge = (side: number) => {
      const [phase, phase2] = [random() * 6, random() * 6];
      return Array.from({ length: SAMPLES + 1 }, (_, i): [number, number] => [
        (length * i) / SAMPLES,
        side * half + (Math.sin(i * 0.5 + phase) * 0.025 + Math.sin(i * 1.3 + phase2) * 0.01) * width
      ]);
    };
    const outline = [
      ...edge(-1),
      ...brushEnd(length, 1, width, -half, half),
      ...edge(1).reverse(),
      ...brushEnd(0, -1, width, half, -half)
    ].map(([along, across]) => point(along, across));
    // thin streaks along the paint, lighter and darker, of uneven lengths
    const streaks = Array.from({ length: Math.round(width / 7) }, (_, i) => {
      const across = (random() - 0.5) * width * 0.9;
      const start = random() * length * 0.35;
      const end = length - random() * length * 0.35;
      const light = i % 3 === 0;
      return {
        d: path(Array.from({ length: 9 }, (_, j) => point(start + ((end - start) * j) / 8, across))),
        color: light ? '#ff7cc0' : '#c8106f',
        width: 1 + random() * 2.5,
        opacity: light ? 0.55 : 0.3
      };
    });
    // the mask's line runs past both ends far enough to cover the strands
    const reveal = path([
      point(-width * 0.7, 0),
      ...Array.from({ length: 13 }, (_, j) => point((length * j) / 12, 0)),
      point(length + width * 0.7, 0)
    ]);
    return { outline: path(outline) + 'Z', streaks, reveal, width, length };
  });
  // where each pass starts and ends along the whole draw (0-1)
  const TOTAL = PASSES.reduce((sum, pass) => sum + pass.length, 0);
  let done = 0;
  const SPANS = PASSES.map((pass) => {
    const start = done;
    done += pass.length / TOTAL;
    return [start, done];
  });

  // Drawn by scroll, from 10px to a quarter of the screen height down: done
  // before the paint drips below scroll into view (portrait reaches them at
  // ~32% of a screen, desktop at ~54%). Driven from JS rather than CSS
  // animation-timeline: scroll(), which iPhone Safari only recently gained;
  // without it the stroke just appeared fully painted.
  const START_PX = 10;
  const END_SCREEN = 0.25;
  // by index: a v-for ref array isn't guaranteed to follow the list's order
  const reveals: SVGPathElement[] = [];
  const svg = ref<SVGSVGElement>();
  // Safari redraws the masks on the CPU each frame and still stutters (Chrome,
  // iPhone's included, draws them smoothly), so there the stroke fades in with
  // the scroll instead: opacity on the whole SVG, which the GPU handles alone.
  const ua = navigator.userAgent;
  const FADE = /Safari/.test(ua) && !/Chrome|Chromium|Android|CriOS|FxiOS|EdgiOS/.test(ua);
  // the page's scroll box (art-gallery.vue), or the document if there's none
  let root: Element = document.documentElement;
  // The draw eases toward the scroll position (a quarter of the way each
  // frame) instead of jumping with each scroll event, so it glides on phones,
  // whose scroll events arrive unevenly.
  const EASE = 0.25;
  let frame = 0;
  let shown = 0;
  const target = () =>
    lessMotion()
      ? 1
      : Math.min(1, Math.max(0, (root.scrollTop - START_PX) / (root.clientHeight * END_SCREEN - START_PX)));
  const paint = () => {
    const goal = target();
    shown += (goal - shown) * EASE;
    if (Math.abs(goal - shown) < 0.001) shown = goal;
    if (FADE && svg.value) svg.value.style.opacity = String(shown);
    // each mask's dash reveals its pass from the start as the offset runs 1 -> 0
    reveals.forEach((el, i) => {
      const [start, end] = SPANS[i];
      const drawn = Math.min(1, Math.max(0, (shown - start) / (end - start)));
      el.style.strokeDashoffset = String(1 - drawn);
    });
    frame = shown === goal ? 0 : requestAnimationFrame(paint);
  };
  const onScroll = () => (frame ||= requestAnimationFrame(paint));
  let scrollTarget: EventTarget = window;
  onMounted(() => {
    const box = svg.value?.closest('[data-scroll-root]');
    if (box) {
      root = box;
      scrollTarget = box;
    } else {
      root = document.scrollingElement ?? document.documentElement;
    }
    shown = target(); // start where the page already is, no catch-up draw
    paint();
    scrollTarget.addEventListener('scroll', onScroll, { passive: true });
  });
  onBeforeUnmount(() => {
    scrollTarget.removeEventListener('scroll', onScroll);
    cancelAnimationFrame(frame);
  });

</script>

<style scoped>
  .paint-svg {
    height: 59%;
    grid-area: 1 / 1;
    align-self: flex-end;
    margin-top: 55%;
    z-index: 5;
    overflow: visible; /* the top pass pokes above the box */
    min-width: 0; /* visible overflow would otherwise widen the grid column to the SVG */
  }

  .paint-svg--fade {
    will-change: opacity;
  }

  /* one dash each mask line's length (pathLength 1); the script slides it
     in from the pass's start as the page scrolls */
  .paint-svg .reveal {
    stroke-dasharray: 1;
    stroke-dashoffset: 1;
  }
</style>
