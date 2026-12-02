<template>
  <div class="art-gallery-page" :class="{ 'in-gallery': inGallery }" data-scroll-root @scroll.passive="onScroll">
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
          <img src="/artgirl_swinging.webp" alt="" aria-hidden="true" />
        </div>
        <PaintStrokeSvg />
        <div class="scroll-indicator">
          <PixelArrowDown />
        </div>
      </section>

      <section ref="gallery" class="gallery-container">
        <PaintDripsSvg />
        <div class="img-galleries">
          <ImageGallery />
        </div>
      </section>
    </template>
  </div>
</template>

<script setup>
  import { onMounted, ref } from 'vue';
  import ImageGallery from '../components/art-gallery/ImageGallery.vue';
  import PaintStrokeSvg from '../components/art-gallery/PaintStrokeSvg.vue';
  import PaintDripsSvg from '../components/art-gallery/PaintDripsSvg.vue';
  import RetroButton from '../components/shared/RetroButton.vue';
  import PixelArrowDown from '../components/shared/PixelArrowDown.vue';

  // Big screens fade the paint out once the hallway pins and the cards start
  // moving (see the styles): the gallery has reached the top of the screen
  const gallery = ref();
  const inGallery = ref(false);
  const onScroll = () => (inGallery.value = gallery.value?.getBoundingClientRect().top <= 0);

  // The opening (the girl swings in and the sketched town fills with paint)
  // starts once the sketch, the painted town and the girl are decoded (at
  // most LOAD_WAIT_MS). Mounted right away, it played over a black screen,
  // then the sketch and the paint popped in late.
  const LOAD_WAIT_MS = 1500;
  const ready = ref(false);
  const decode = (src) => {
    const img = new Image();
    img.src = src;
    return img.decode().catch(() => {});
  };
  onMounted(async () => {
    await Promise.race([
      Promise.all(['/art_gallery.webp', '/art_gallery_painted.webp', '/artgirl_swinging.webp'].map(decode)),
      new Promise((resolve) => setTimeout(resolve, LOAD_WAIT_MS))
    ]);
    ready.value = true;
  });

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

  /* Centered on the stroke's heart. The stroke SVG scales with the page's
     width, putting the heart at 19.02% across and 55.55% of the width down
     (measured at 1000 to 1920 wide); a fixed spot drifted off it. */
  .scroll-indicator {
    position: absolute;
    top: 55.55cqi;
    left: 19.02cqi;
    translate: -50% -50%;
    z-index: 20;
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

  /* The painted version overlay */
  .hero-img::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-image: url('/art_gallery_painted.webp');
    background-size: 100% 100%;
    background-position: center;
    opacity: 0;
    animation: paintReveal 1s ease 400ms forwards;
    z-index: 1; /* Sit above the sketch image */
  }

  .hero-img img {
    display: block;
    width: 100%;
    position: sticky;
    bottom: 0;
    z-index: -1;
    animation: sketchFade 1s ease 400ms forwards;
  }

  @keyframes paintReveal {
    to {
      opacity: 1;
    }
  }

  @keyframes sketchFade {
    to {
      opacity: 0;
    }
  }

  .art-girl-hero {
    position: absolute;
    top: 50svh;
    margin-inline: auto;
    width: 45%;
    z-index: 10;
    filter: drop-shadow(-8px 8px 16px rgba(0, 0, 0, 0.276));
  }

  .art-girl-hero img {
    width: 100%;
    filter: drop-shadow(-2px 2px 8px black);
    opacity: 0;
    animation: fadeIn 1s ease 300ms forwards; /* 0s delay */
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
    top: 0;
    z-index: 15;
    /* backwards, not forwards: once in, opacity is free for the fade below */
    animation: fadeIn 1s ease 300ms backwards;
  }

  /* 1200px+: the drips are a big band across the top (22vw tall) and the
     stroke a wide sweep, so once the cards start scrolling they fade out and
     leave the gallery the whole screen; they come back scrolling up past it */
  @media (min-width: 1200px) {
    .paint-svg,
    :deep(.svg-paint-drips) {
      transition: opacity 0.5s ease;
    }

    .in-gallery .paint-svg,
    .in-gallery :deep(.svg-paint-drips) {
      opacity: 0;
    }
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
      top: var(--dot-y);
      left: var(--dot-x);
      translate: -50% -50%;
    }
  }
</style>
