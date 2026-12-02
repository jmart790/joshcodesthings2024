<template>
  <section
    ref="root"
    class="wheel-column"
    :class="{ dragging: isDragging }"
    aria-label="Projects, up and down arrows turn the wheel"
    @pointerdown="startDrag"
  >
    <div class="wheel-container" :style="{ transform: `translateY(-50%) rotate(${currentRotation}deg)` }">
      <!-- The gear art is a pre-rendered image, not SVG: its wear texture is two
           noise filters, which phones re-ran on every frame of every turn. -->
      <div class="gear-bg" :style="{ transform: `rotate(${gearRotation}deg)` }">
        <img src="/gear.webp" alt="" draggable="false" />
      </div>
      <!-- Labels ride on their own rotor with the same rotation and transition as the gear,
           so they stay glued to their segment while it turns. -->
      <div class="wheel-rotor" :style="{ transform: `rotate(${rotorRotation}deg)` }">
        <div
          v-for="item in slots"
          :key="item.slot"
          class="wheel-item"
          :class="{ active: item.offset === 0 }"
          :style="getItemStyle(item)"
          role="button"
          :tabindex="item.offset === 0 ? 0 : -1"
          :aria-current="item.offset === 0 ? 'true' : undefined"
          @click.stop="selectItem(item.index)"
          @keydown.down.prevent="turn(1)"
          @keydown.up.prevent="turn(-1)"
        >
          <span class="wheel-logo" :class="item.project.logoClass">
            {{ item.project.name }}
          </span>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { computed, nextTick, ref, watch } from 'vue';
  import type { Project } from '../../data/projects';

  const props = defineProps<{
    projects: Project[];
    activeIndex: number;
  }>();

  const emit = defineEmits<{
    (e: 'select', index: number): void;
  }>();

  const ANGLE_STEP = 30;
  const SLOT_COUNT = 360 / ANGLE_STEP; // one label per gear segment

  // ponytail: slot s permanently holds project (startIndex + s) % n. That only
  // wraps seamlessly when the project count divides 12 (1, 2, 3, 4, 6 or 12);
  // any other count shows a repeat seam on the far side as the wheel spins.
  const startIndex = props.activeIndex;
  const rotationIndex = ref(0);

  watch(
    () => props.activeIndex,
    (newVal, oldVal) => {
      if (oldVal === undefined) return;
      const total = props.projects.length;
      if (total === 0) return;

      let diff = newVal - oldVal;

      // Turn the short way round.
      if (diff > total / 2) diff -= total;
      if (diff < -total / 2) diff += total;

      rotationIndex.value -= diff;
    },
    { immediate: true }
  );

  const mod = (a: number, n: number) => ((a % n) + n) % n;

  const slots = computed(() => {
    const total = props.projects.length;
    if (total === 0) return [];

    return Array.from({ length: SLOT_COUNT }, (_, slot) => {
      const index = mod(startIndex + slot, total);
      // Steps away from the selected position (left side of the wheel), -6..5.
      let offset = mod(slot + rotationIndex.value, SLOT_COUNT);
      if (offset >= SLOT_COUNT / 2) offset -= SLOT_COUNT;
      return { slot, index, offset, project: props.projects[index] };
    });
  });

  // Must match the media query in personal-projects.vue: in portrait the cog is
  // turned 90deg to the bottom edge, so dragging left plays the role of dragging down.
  const PORTRAIT = '(orientation: portrait), (max-width: 1120px) and (min-height: 600px)';
  let horizontal = false;
  const dragPos = (event: PointerEvent) => (horizontal ? -event.clientX : event.clientY);

  // Each STEP_PX of drag turns one 30deg step, and the wheel follows the
  // pointer 1:1 in between, so passing a step doesn't jump.
  const STEP_PX = 60;
  const isDragging = ref(false);
  let dragged = false; // moved a step, so the release isn't also a click
  const startPos = ref(0);
  const currentPos = ref(0);

  const dragAngleOffset = computed(() => {
    if (!isDragging.value) return 0;
    return ((currentPos.value - startPos.value) * -ANGLE_STEP) / STEP_PX;
  });

  const rotorRotation = computed(() => rotationIndex.value * ANGLE_STEP + dragAngleOffset.value);
  // +30 keeps the art's spokes between labels (any multiple of 30 works with the SVG).
  const gearRotation = computed(() => rotorRotation.value + 30);

  const currentRotation = ref(0);

  // keyboard: same steps as a drag (down = next), keeping focus on the selected label
  const root = ref<HTMLElement | null>(null);
  async function turn(step: number) {
    const total = props.projects.length;
    emit('select', (props.activeIndex + step + total) % total);
    await nextTick();
    root.value?.querySelector<HTMLElement>('.wheel-item.active')?.focus();
  }

  // Pointer events cover mouse, touch and pen in one path (touch-action: none
  // keeps the browser from scrolling instead). Listening on window, not with
  // pointer capture, so a tap still clicks the label under it.
  function startDrag(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return;
    isDragging.value = true;
    dragged = false;
    horizontal = window.matchMedia(PORTRAIT).matches;
    startPos.value = currentPos.value = dragPos(event);

    window.addEventListener('pointermove', onDrag);
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
  }

  function onDrag(event: PointerEvent) {
    if (!isDragging.value || !event.isPrimary) return;
    currentPos.value = dragPos(event);

    const diff = currentPos.value - startPos.value;
    if (Math.abs(diff) < STEP_PX) return;

    // drag down (left in portrait) = next
    const step = diff > 0 ? 1 : -1;
    const total = props.projects.length;
    emit('select', (props.activeIndex + step + total) % total);
    startPos.value += step * STEP_PX;
    dragged = true;
  }

  function stopDrag() {
    isDragging.value = false;
    window.removeEventListener('pointermove', onDrag);
    window.removeEventListener('pointerup', stopDrag);
    window.removeEventListener('pointercancel', stopDrag);
  }

  function getItemStyle({ slot, offset }: { slot: number; offset: number }) {
    // Fixed spot on the rotor: rotate about the gear center, then push straight out,
    // so the label sits exactly midway between two spokes and never moves relative to them.
    return {
      transform: `rotate(${slot * ANGLE_STEP}deg) translateX(calc(-1 * var(--wheel-radius)))`,
      opacity: Math.max(0.2, 1 - Math.abs(offset) * 0.15),
      zIndex: 50 - Math.abs(offset),
      '--offset': offset // the page's opening lights the labels top to bottom
    };
  }

  function selectItem(index: number) {
    if (dragged) return;
    emit('select', index);
  }
</script>

<style scoped>
  .wheel-column {
    /* gear center to label center; portrait pushes labels out toward the rim */
    --wheel-radius: 278px;

    position: absolute;
    right: 0;
    top: 0;
    height: 100%;
    width: 50vw;
    overflow: hidden;
    pointer-events: auto;
    cursor: grab;
    user-select: none;
    touch-action: none; /* the drag turns the cog; don't let touch scroll/zoom the page */
    z-index: 50;
  }

  .wheel-column:active {
    cursor: grabbing;
  }

  .wheel-container {
    position: absolute;
    top: 50%;
    right: -35px;
    width: 0;
    height: 0;
  }

  .wheel-rotor {
    position: absolute;
    top: 0;
    left: 0;
    width: 0;
    height: 0;
    /* Must match .gear-bg so labels and gear turn as one. */
    transition: transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .gear-bg {
    position: absolute;
    top: -550px;
    left: -550px;
    width: 1100px;
    height: 1100px;
    z-index: -1;
    pointer-events: none;
    transition: transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
    will-change: transform; /* its own GPU layer, so turning it only recomposites */
  }

  /* The image is the gear's 1024-unit art plus 128 units each side, room
     for its drop shadow to fade out fully (a cut-off shadow showed as a faint
     line), so it overhangs the 1100px box by 12.5% each way. */
  .gear-bg img {
    position: absolute;
    inset: -12.5%;
    width: 125%;
    height: 125%;
  }

  /* while dragging, the wheel follows the pointer directly */
  .dragging .wheel-rotor,
  .dragging .gear-bg {
    transition: none;
  }

  .wheel-item {
    position: absolute;
    top: 0;
    left: 0;
    width: 125px;
    height: 70px;
    /* Centered on the gear's middle; the inline transform pushes it out. */
    margin-top: -35px;
    margin-left: -62.5px;
    line-height: 1.3;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: opacity 0.4s ease;
  }

  .wheel-item:focus-visible {
    outline: 3px solid #ffcc00;
    outline-offset: 4px;
  }

  .wheel-item:hover {
    filter: brightness(1.2);
  }

  .wheel-logo {
    font-size: 1.1rem;
    font-weight: 900;
    color: #fff;
    font-family: 'Press Start 2P';
    display: flex;
    flex-direction: column; /* Keep column just in case, but min-content does the heavy lifting */
    width: min-content; /* Force wrap at every word */
    align-items: flex-end;
    justify-content: center;
    text-align: center;
    line-height: 1.2;
    transition: all 0.3s ease;
  }

  /* gray, not a grayscale filter: twelve filtered labels on the turning rotor
     were redrawn every frame */
  .wheel-item:not(.active) .wheel-logo {
    color: #4e4e4e !important;
    text-shadow: 1px 1px 0 rgba(0, 0, 0, 0.5);
    -webkit-text-stroke: 0px;
    -webkit-text-fill-color: #4e4e4e;
    background: none !important;
  }

  .active .wheel-logo {
    background-image: linear-gradient(to bottom, #ffeebb, #cd7f32, #8b4513);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    filter: drop-shadow(0 0 2px rgba(49, 43, 5, 0.5));
    -webkit-text-stroke: 0.5px #3e1e05;
  }

  /* Portrait: cog lies along the bottom edge, center below the screen, so its top
     arc shows with the selected label at 12 o'clock. Scale/drop vars come from
     personal-projects.vue. rotate/scale (not transform) so they stack on the
     inline transform. 90deg is a multiple of the 30deg step, so spokes stay
     between labels. */
  @media (orientation: portrait), (max-width: 1120px) and (min-height: 600px) {
    .wheel-column {
      --wheel-radius: 318px; /* max before text hits the steel rim (r 354) */
      top: auto;
      bottom: 0;
      left: 0;
      width: 100%;
      height: var(--cog-peek);
      /* the strip's top edge sits just above the cog; clipping there cut its
         shadow off in a visible line (the page itself clips the rest) */
      overflow: visible;
    }

    .wheel-container {
      top: calc(100% + var(--cog-drop));
      right: auto;
      left: 50%;
      rotate: 90deg;
      scale: var(--cog-scale);
    }

    /* undo the 90deg so labels read upright, following the rim */
    .wheel-logo {
      rotate: -90deg;
    }
  }
</style>
