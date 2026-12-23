<template>
  <div class="art-gallery-page" data-scroll-root>
    <div class="back-button">
      <RetroButton sfx="back" @click="$router.push('/stage-select')">&lt; Back</RetroButton>
    </div>
    <!-- the scene waits for its images (see the script) -->
    <template v-if="ready">
      <section class="hero-img">
        <img src="/art_gallery.webp" alt="" aria-hidden="true" />
      </section>
      <section class="main">
        <div class="art-girl-hero">
          <span class="hero-beam beam-streak" aria-hidden="true"></span>
          <img src="/artgirl_swinging.webp" alt="" aria-hidden="true" />
        </div>
        <PaintStrokeSvg />
        <!-- the page itself doesn't scroll by keyboard (its pinned hallway
             does), so the arrow is a button down to the hallway -->
        <button type="button" class="scroll-indicator" aria-label="Skip to the gallery" @click="toGallery">
          <PixelArrowDown />
        </button>
      </section>

      <section class="gallery-container">
        <PaintDripsSvg />
        <div class="img-galleries">
          <ImageGallery />
        </div>
      </section>
    </template>
  </div>
</template>

<script setup>
  import { onBeforeUnmount, onMounted, ref } from 'vue';
  import ImageGallery from '../components/art-gallery/ImageGallery.vue';
  import PaintStrokeSvg from '../components/art-gallery/PaintStrokeSvg.vue';
  import PaintDripsSvg from '../components/art-gallery/PaintDripsSvg.vue';
  import RetroButton from '../components/shared/RetroButton.vue';
  import PixelArrowDown from '../components/shared/PixelArrowDown.vue';
  import { playSfx } from '../state/sfx';
  import { lessMotion } from '../state/settings';

  // The opening (the girl beams in over the sketched town, then paint
  // spreads out from her across it) starts once the sketch, the painted town and the girl are decoded (at
  // most LOAD_WAIT_MS). Mounted right away, it played over a black screen,
  // then the sketch and the paint popped in late. Animations off: no opening,
  // no wait.
  const LOAD_WAIT_MS = 1500;
  const ready = ref(lessMotion());
  const decode = (src) => {
    const img = new Image();
    img.src = src;
    return img.decode().catch(() => {});
  };
  onMounted(async () => {
    if (!ready.value) await Promise.race([
      Promise.all(['/art_gallery.webp', '/art_gallery_painted.webp', '/artgirl_swinging.webp'].map(decode)),
      new Promise((resolve) => setTimeout(resolve, LOAD_WAIT_MS))
    ]);
    ready.value = true;
    // the teleport sound as her beam falls, then a charged blast as the paint
    // bursts out from her (their CSS delays; the beam alone with no motion,
    // when the paint is just there)
    const still = lessMotion();
    timers.push(window.setTimeout(() => playSfx('beam-in'), still ? 0 : BEAM_MS));
    if (!still) timers.push(window.setTimeout(() => playSfx('charge-shot'), PAINT_MS));
  });
  const BEAM_MS = 300; // .hero-beam's animation delay
  const PAINT_MS = 1000; // .hero-img::after's (paint-spread) delay
  const timers = [];
  onBeforeUnmount(() => timers.forEach(clearTimeout));

  // Glides this page's own scroll box down to where the hallway pins, slowly
  // enough to watch the paint on the way, then hands focus to the gallery
  // bar's Next button (Enter steps piece by piece). A wheel, touch or key
  // from the visitor stops the glide where it is.
  const GLIDE_MS = 2400;
  const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const toGallery = () => {
    playSfx('cursor');
    const root = document.querySelector('[data-scroll-root]');
    const gallery = root?.querySelector('.image-gallery');
    if (!gallery) return;
    gallery.querySelector('[aria-label="Next piece"]')?.focus({ preventScroll: true });
    const from = root.scrollTop;
    const to = from + gallery.getBoundingClientRect().top - root.getBoundingClientRect().top;
    if (lessMotion()) return root.scrollTo({ top: to });
    let stopped = false;
    const stop = () => (stopped = true);
    const events = ['wheel', 'touchstart', 'keydown'];
    events.forEach((type) => root.addEventListener(type, stop, { once: true, passive: true }));
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / GLIDE_MS);
      if (!stopped) root.scrollTop = from + (to - from) * easeInOut(t);
      if (t < 1 && !stopped) requestAnimationFrame(step);
      else events.forEach((type) => root.removeEventListener(type, stop));
    };
    requestAnimationFrame(step);
  };

  // inspired by: https://codepen.io/MalaikaIshtiaq/pen/MNbXyx
</script>

<style scoped>
  /* The page scrolls inside this full-screen box, not the document. Phone
     browsers hide their toolbars when the document scrolls, which changed the
     visible height mid-scroll and jolted the pinned hallway; an inner scroller
     leaves the toolbars (and the height) alone. The sticky hero and hallway
     stick to this box, and the gallery reads its scroll position from it
     ([data-scroll-root]). The paint-stroke SVG is wider than the screen, so
     sideways overflow is hidden. */
  .art-gallery-page {
    position: fixed;
    inset: 0;
    display: grid;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
    isolation: isolate; /* Create new stacking context cleanly */
    /* what shows if Safari is late painting the scene mid-scroll: the plaza's
       peach over the hallway's dusk, scrolling with the page */
    background: linear-gradient(#eda389 0, #eda389 100svh, #3a2a45 200svh) local;
  }

  .back-button {
    position: fixed;
    top: var(--page-gutter);
    left: var(--page-gutter);
    z-index: 100;
  }

  .main {
    /* cqi: the stroke's size and place scale with this box's width */
    container-type: inline-size;
    position: relative;
    display: grid;
    align-items: start;
    justify-items: center;
    grid-area: 1/1;
  }

  /* Across: on the stroke's start, which the SVG puts 19.02% of the page's
     width in (measured at 1000 to 1920 wide). Down: its bottom sits two gutters
     above the first screen's bottom, so it's never cut off. */
  .scroll-indicator {
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
    position: absolute;
    top: calc(100svh - 2 * var(--page-gutter));
    left: 19.02cqi;
    translate: -50% -100%;
    z-index: 20;
  }

  .scroll-indicator:focus-visible {
    outline: 3px solid #ff5fa2;
    outline-offset: 2px;
  }

  .hero-img {
    /* Span the main + gallery rows. Auto-placed, it landed in its own third row
       after the gallery, leaving a screen-and-a-half of background-only scroll. */
    grid-area: 1 / 1 / 3 / 2;
    align-self: end;
    position: sticky;
    bottom: 0;
    width: 100%;
    /* No explicit height, let top/bottom stretch it */
    z-index: -1; /* Behind content */
    pointer-events: none;
  }

  /* The opening: the girl beams in over the sketched town (Mega Man X
     style, src/styles/beam.css), then the painted town spreads out from her
     in a growing circle, as if she painted it. */
  .hero-img::after {
    /* her middle on the first screen (the hero box starts at the page top):
       .art-girl-hero's top plus half her height (her image is 0.56 as tall
       as wide, and 45% of the screen wide) */
    --paint-from: 50% calc(50svh + 12.6vw);

    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-image: url('/art_gallery_painted.webp');
    background-size: 100% 100%;
    background-position: center;
    animation: paint-spread 1.3s cubic-bezier(0.55, 0, 0.35, 1) 1s both;
    z-index: 1; /* Sit above the sketch image */
  }

  .hero-img img {
    display: block;
    width: 100%;
    position: sticky;
    bottom: 0;
    z-index: -1;
    /* once the paint (::after) covers it, the sketch stops being drawn: one
       scene-sized layer to paint while scrolling, not two */
    animation: sketch-done 0s 2.3s forwards;
  }

  @keyframes sketch-done {
    to {
      visibility: hidden;
    }
  }

  @keyframes paint-spread {
    from {
      clip-path: circle(0 at var(--paint-from));
    }
    to {
      clip-path: circle(200vmax at var(--paint-from)); /* past the far corners of the whole (two screen) scene */
    }
  }

  .art-girl-hero {
    position: absolute;
    top: 50svh;
    margin-inline: auto;
    width: 45%;
    z-index: 10;
    /* a soft cast shadow, deeper than before so she lifts off the busy town */
    filter: drop-shadow(-10px 12px 18px rgba(0, 0, 0, 0.45));
  }

  .art-girl-hero img {
    width: 100%;
    filter: drop-shadow(-2px 2px 8px black);
    transform-origin: bottom center;
    animation: materialize 0.45s var(--ease-out) 0.5s backwards;
  }

  /* her teleport beam, in her pink */
  .hero-beam {
    --beam-color: rgba(255, 120, 200, 0.85);
    --beam-glow: rgba(255, 40, 160, 0.8);
    --beam-blur: 2rem;

    top: 0;
    bottom: 0;
    left: 50%;
    width: 22%;
    animation: beam 0.6s linear 0.3s both;
  }

  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(-25%);
      scale: 0.9;
    }
    to {
      opacity: 1;
      transform: translateY(0);
      scale: 1;
    }
  }

  .gallery-container {
    width: 100%;
    display: grid;
    grid-area: 2/1;
  }

  .gallery-container img,
  .img-galleries {
    grid-area: 1/1;
  }

  /* The drips stay pinned to the top of the screen through the whole
     gallery, so the background above them never shows. They sit above the
     paint stroke (z-index 5) and Art Girl (10), so as those scroll up the
     stroke runs into the drips and disappears there, the paint pooling at the
     top of the screen, instead of sliding over them. */
  :deep(.svg-paint-drips) {
    grid-area: 1/1;
    align-self: start;
    position: sticky;
    /* The wave's low points hang ~7.2% of the width down. On wider screens
       pull it up so they end by 5rem, clear of the gallery's scroll bar
       (ImageGallery.vue, a gutter + 4rem down); never pushed down. */
    top: min(0px, 5rem - 7.2vw);
    z-index: 15;
    animation: fadeIn 1s ease 300ms backwards;
  }

  .img-galleries {
    display: grid;
  }

  .gallery-container img {
    width: 100%;
    height: 100svh;
    position: sticky;
    top: 0;
    object-fit: cover;
    z-index: -1;
  }

  /* Narrow screens (portrait, or anything under 7:5, the hallway scene's own
     shape, so nearly square desktop windows too): the background is one tall
     image (plaza over hallway) sized for a wide screen. Scaled by width it's
     less than a screen tall per scene here, so both scenes show at once.
     Instead size it by height so each scene fills the viewport, close to
     desktop (1440x900 shows 900 / 2063 = 44% of it; this shows 48%),
     cropping the sides around the center. ImageGallery.vue aims its 3D
     perspective at the hallway's vanishing point in this crop. */
  @media (max-aspect-ratio: 7/5) {
    .hero-img img {
      height: 210svh;
      object-fit: cover;
    }

    .hero-img::after {
      background-size: cover;
      /* she's min(75%, 60svh) wide here */
      --paint-from: 50% calc(50svh + 0.28 * min(75vw, 60svh));
    }

    .art-girl-hero {
      width: min(75%, 60svh); /* by height too, for nearly square windows */
    }

    /* Paint stroke: its draw starts from the path's end, a round-capped dot at
       (277.5, 118) in the SVG's 1025x437 viewBox. At 60svh tall that dot sits
       38.1svh from the SVG's left, 16.2svh from its top, radius 8.2svh. Place the
       SVG so the dot lands in the first screen's bottom-left corner (center at
       --dot-x / --dot-y); the arrow centers on it. The row ends exactly at the
       SVG's bottom (dot + 43.8svh), where the drips start, so the stroke's
       bottom edge runs straight into the drips as one shape instead of
       overlapping them. */
    .main {
      --dot-x: calc(var(--page-gutter) + 10svh);
      --dot-y: calc(90svh - var(--page-gutter));
      min-height: calc(var(--dot-y) + 43.8svh);
    }

    .paint-svg {
      align-self: start;
      justify-self: start;
      height: 60svh;
      margin-top: calc(var(--dot-y) - 16.2svh);
      margin-left: calc(var(--dot-x) - 38.1svh);
    }

    .scroll-indicator {
      left: var(--dot-x);
    }
  }
</style>
