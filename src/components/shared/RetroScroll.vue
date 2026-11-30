<template>
  <div class="retro-scroll">
    <!-- A scroll box with an always-visible scrollbar in a chrome case (system
         scrollbars hide on macOS and phones). Drag the red thumb, or click the
         track to jump; wheel, touch and keys scroll as usual. The bar only
         shows when the content overflows. (Comments stay inside the root: one
         before it would make this a fragment, which <Transition> can't animate.) -->
    <div ref="box" class="scroll-box" tabindex="0" @scroll="update">
      <div ref="content">
        <slot />
      </div>
    </div>
    <!-- hidden with visibility, not display, so it can still be measured -->
    <div ref="track" class="track" :class="{ idle: !scrollable }" aria-hidden="true" @pointerdown="jumpTo">
      <div
        class="thumb"
        :style="{ height: `${thumb.size}px`, translate: `0 ${thumb.offset}px` }"
        @pointerdown.stop="startDrag"
        @pointermove="drag"
        @pointerup="endDrag"
        @pointercancel="endDrag"
      ></div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { onBeforeUnmount, onMounted, reactive, ref } from 'vue';

  const MIN_THUMB = 28;
  const TRACK_PADDING = 2; // .track's padding: the chrome case around the thumb's lane

  const box = ref<HTMLElement>();
  const content = ref<HTMLElement>();
  const track = ref<HTMLElement>();
  const scrollable = ref(false);
  const thumb = reactive({ size: 0, offset: 0 });

  // track space the thumb can travel, and the content distance that maps to
  const lane = () => (track.value?.clientHeight ?? 0) - 2 * TRACK_PADDING;
  const travel = () => lane() - thumb.size;
  const range = () => box.value!.scrollHeight - box.value!.clientHeight;

  const update = () => {
    const el = box.value;
    if (!el || !track.value) return;
    scrollable.value = el.scrollHeight > el.clientHeight + 1;
    thumb.size = Math.max(MIN_THUMB, (el.clientHeight / el.scrollHeight) * lane());
    thumb.offset = range() > 0 ? (el.scrollTop / range()) * travel() : 0;
  };

  // dragging the thumb moves the content by the matching distance
  let dragStart: { y: number; scrollTop: number } | null = null;
  const startDrag = (event: PointerEvent) => {
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
    dragStart = { y: event.clientY, scrollTop: box.value!.scrollTop };
  };
  const drag = (event: PointerEvent) => {
    if (!dragStart || travel() <= 0) return;
    box.value!.scrollTop = dragStart.scrollTop + ((event.clientY - dragStart.y) * range()) / travel();
  };
  const endDrag = () => (dragStart = null);

  // clicking the track centers the thumb there
  const jumpTo = (event: PointerEvent) => {
    const top = track.value!.getBoundingClientRect().top + TRACK_PADDING;
    const offset = event.clientY - top - thumb.size / 2;
    box.value!.scrollTop = (Math.min(Math.max(offset, 0), travel()) / travel()) * range();
  };

  // content swaps and resizes change what fits
  const observer = new ResizeObserver(update);
  onMounted(() => {
    observer.observe(box.value!);
    observer.observe(content.value!);
    update();
  });
  onBeforeUnmount(() => observer.disconnect());
</script>

<style scoped>
  .retro-scroll {
    --track-width: 12px;

    position: relative;
    height: 100%;
  }

  .scroll-box {
    /* contains its content's absolutely positioned screen reader text */
    position: relative;
    height: 100%;
    overflow-y: auto;
    padding: var(--scroll-padding, 0);
    box-sizing: border-box;
    scrollbar-width: none;
    outline: none;
  }

  .scroll-box::-webkit-scrollbar {
    display: none;
  }

  /* chrome case, dark inside */
  .track {
    position: absolute;
    top: var(--track-top, 1rem);
    bottom: var(--track-bottom, 1rem);
    right: var(--track-right, 4px);
    width: var(--track-width);
    padding: 2px;
    box-sizing: border-box;
    background:
      linear-gradient(#000119, #000119) content-box,
      linear-gradient(90deg, #81849d, #9ca1be 30%, #3b404b 60%, #8b90ad);
    cursor: pointer;
    touch-action: none;
  }

  .track.idle {
    visibility: hidden;
  }

  /* a solid red grip (the title's red), shaded like a rounded bar; plain so
     it isn't mistaken for the gold trophy bar */
  .thumb {
    width: 100%;
    background: linear-gradient(90deg, #ff6b6b, #e3141f 40%, #940001 75%, #5c0001);
    cursor: grab;
    touch-action: none;
  }

  .thumb:active {
    cursor: grabbing;
    filter: brightness(1.2);
  }

  .scroll-box:focus-visible + .track {
    outline: 2px solid #ffcc00;
    outline-offset: 2px;
  }
</style>
