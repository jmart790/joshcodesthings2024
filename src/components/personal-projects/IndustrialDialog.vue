<template>
  <div class="industrial-dialog-card">
    <!-- Outer Frame Content -->
    <div class="outer-frame-elements">
      <!-- 4 Corner Rivets for Outer Frame -->
      <div class="rivet outer top-left"></div>
      <div class="rivet outer top-right"></div>
      <div class="rivet outer bottom-left"></div>
      <div class="rivet outer bottom-right"></div>

      <!-- Bottom Center Caution Tape -->
      <div class="caution-tape bottom-center"></div>
    </div>

    <!-- Inner Frame (The second border) -->
    <div class="inner-frame-border">
      <!-- Top Center Caution Tape (on inner frame) -->
      <div class="caution-tape top-center"></div>

      <!-- Inner Frame Rivets (Side and Bottom) -->
      <div class="rivet inner left-1"></div>
      <div class="rivet inner left-2"></div>
      <div class="rivet inner left-3"></div>
      <div class="rivet inner left-4"></div>
      <div class="rivet inner left-5"></div>

      <div class="rivet inner right-1"></div>
      <div class="rivet inner right-2"></div>
      <div class="rivet inner right-3"></div>
      <div class="rivet inner right-4"></div>
      <div class="rivet inner right-5"></div>

      <div class="screen-container" :class="`show-${tab}`">
        <header class="dialog-header">
          <h2 class="dialog-title">{{ project.name }}</h2>
        </header>

        <!-- Tablets and phones only (hidden on wider screens, where everything
             fits): the demo and the details (description and links) take turns. -->
        <div class="card-tabs" role="tablist" aria-label="Project">
          <button
            v-for="t in TABS"
            :id="`project-tab-${t.id}`"
            :key="t.id"
            type="button"
            role="tab"
            class="card-tab"
            :class="{ active: tab === t.id }"
            :aria-selected="tab === t.id"
            :aria-controls="t.controls"
            :tabindex="tab === t.id ? 0 : -1"
            @click="chooseTab(t.id)"
            @keydown.left.right.prevent="flipTab"
          >
            {{ t.label }}
          </button>
        </div>

        <div class="dialog-content">
          <div id="project-description" class="description-box" :class="{ overflows: bar.show }">
            <TypeWriter
              ref="description"
              class="description-text"
              :tabindex="bar.show ? 0 : undefined"
              :text="project.description"
              :delay="800"
              :speed="10"
              @scroll="measureBar"
            />
            <!-- touch screens: an always-on scrollbar (see the styles) -->
            <div v-if="bar.show" class="scroll-rail" aria-hidden="true">
              <div class="scroll-thumb" :style="{ height: `${bar.height}px`, translate: `0 ${bar.top}px` }"></div>
            </div>
          </div>

          <div id="project-demo" class="project-screenshot-container">
            <!-- Demo: WebM (VP9) first, MP4 fallback for Safari; poster shows while it loads.
                 Click opens the larger view. -->
            <button
              v-if="project.video"
              type="button"
              class="video-trigger"
              aria-label="Open demo in larger view"
              @click.stop="openModal"
            >
              <video
                ref="inlineVideo"
                :key="project.video"
                :poster="`${project.video}.jpg`"
                :autoplay="!reducedMotion"
                preload="none"
                loop
                muted
                playsinline
                class="project-video"
              >
                <source :src="`${project.video}.webm`" type="video/webm" />
                <source :src="`${project.video}.mp4`" type="video/mp4" />
              </video>
              <span class="video-expand-hint"><span class="touch-only">Tap to </span>Expand</span>
            </button>
            <!-- Placeholder for screenshot -->
            <div v-else class="screenshot-placeholder">
              <span>{{ project.name }} Screenshot</span>
            </div>
          </div>
        </div>

        <footer id="project-links" class="dialog-footer">
          <button v-if="project.github" class="industrial-btn wood" @click.stop="openLink(project.github)">
            <div class="btn-rivet top-left"></div>
            <div class="btn-rivet top-right"></div>
            <div class="btn-rivet bottom-left"></div>
            <div class="btn-rivet bottom-right"></div>
            GitHub
          </button>
          <button
            v-if="project.demoLink"
            class="industrial-btn metal"
            aria-label="Live site"
            @click.stop="openLink(project.demoLink)"
          >
            <div class="btn-rivet top-left"></div>
            <div class="btn-rivet top-right"></div>
            <div class="btn-rivet bottom-left"></div>
            <div class="btn-rivet bottom-right"></div>
            Live<span class="wide-only"> Site</span>
          </button>
        </footer>
      </div>
    </div>

    <!-- Native <dialog>: top layer, Esc to close, focus handled by the browser.
         @wheel.stop keeps the page's wheel handler from switching projects underneath. -->
    <dialog
      v-if="project.video"
      ref="modal"
      class="demo-modal"
      :aria-label="`${project.name} demo`"
      @click="onModalClick"
      @close="onModalClose"
      @wheel.stop
    >
      <div class="demo-modal__frame">
        <div class="rivet outer top-left"></div>
        <div class="rivet outer top-right"></div>
        <div class="rivet outer bottom-left"></div>
        <div class="rivet outer bottom-right"></div>
        <div class="caution-tape top-center"></div>

        <header class="demo-modal__header">
          <h2 class="dialog-title">{{ project.name }}</h2>
          <button type="button" class="industrial-btn metal demo-modal__close" @click="closeModal">
            <div class="btn-rivet top-left"></div>
            <div class="btn-rivet top-right"></div>
            <div class="btn-rivet bottom-left"></div>
            <div class="btn-rivet bottom-right"></div>
            Close
          </button>
        </header>

        <div class="demo-modal__screen">
          <video
            v-if="isModalOpen"
            ref="modalVideo"
            :poster="`${project.video}.jpg`"
            autoplay
            loop
            muted
            playsinline
            controls
            class="demo-modal__video"
          >
            <source :src="`${project.video}.webm`" type="video/webm" />
            <source :src="`${project.video}.mp4`" type="video/mp4" />
          </video>
        </div>

        <div class="caution-tape bottom-center"></div>
      </div>
    </dialog>
  </div>
</template>

<script setup lang="ts">
  import { lessMotion } from '../../state/settings';
  import { playSfx } from '../../state/sfx';
  import { nextTick, onMounted, onUnmounted, reactive, ref, type ComponentPublicInstance } from 'vue';
  import type { Project } from '../../data/projects';
  import TypeWriter from '../shared/TypeWriter.vue';

  defineProps<{
    project: Project;
  }>();

  defineEmits(['click']);

  // Tablet and phone tabs. The choice holds while switching projects, so a visitor
  // reading details can keep reading them.
  type Tab = 'demo' | 'details';
  const TABS: { id: Tab; label: string; controls: string }[] = [
    { id: 'demo', label: 'Demo', controls: 'project-demo' },
    { id: 'details', label: 'Details', controls: 'project-description project-links' }
  ];
  const tab = ref<Tab>('demo');

  function chooseTab(id: Tab) {
    if (id === tab.value) return;
    playSfx('cursor');
    tab.value = id;
  }

  // arrow keys: two tabs, so either arrow flips to the other one
  async function flipTab() {
    const next = tab.value === 'demo' ? 'details' : 'demo';
    chooseTab(next);
    await nextTick();
    document.getElementById(`project-tab-${next}`)?.focus();
  }

  // Reduced motion: no autoplay, the poster stands in until the visitor opens the demo.
  const reducedMotion = lessMotion();

  // Phones only show their own scrollbar while the text is moving, so a
  // longer description gave no sign there was more to read. This drawn one
  // (shown on touch screens only) stays up whenever the text overflows. It's
  // re-measured as the text types in, on scroll and when the box resizes
  // (including the Details tab showing it).
  const description = ref<ComponentPublicInstance>();
  const bar = reactive({ show: false, height: 0, top: 0 });
  function measureBar() {
    const el = description.value?.$el as HTMLElement | undefined;
    if (!el) return;
    const { scrollHeight, clientHeight, scrollTop } = el;
    bar.show = scrollHeight > clientHeight + 1;
    if (!bar.show) return;
    bar.height = Math.max(24, (clientHeight * clientHeight) / scrollHeight);
    bar.top = (scrollTop / (scrollHeight - clientHeight)) * (clientHeight - bar.height);
  }
  let observers: { disconnect(): void }[] = [];
  onMounted(() => {
    const el = description.value?.$el as HTMLElement;
    const typed = new MutationObserver(measureBar);
    typed.observe(el, { childList: true, characterData: true, subtree: true });
    const resized = new ResizeObserver(measureBar);
    resized.observe(el);
    observers = [typed, resized];
  });
  onUnmounted(() => observers.forEach((o) => o.disconnect()));

  const inlineVideo = ref<HTMLVideoElement>();
  const modalVideo = ref<HTMLVideoElement>();
  const modal = ref<HTMLDialogElement>();
  const isModalOpen = ref(false);

  function openLink(url: string) {
    window.open(url, '_blank');
  }

  // Phones: the frame can't get much bigger than the screen's width, so hand the
  // video to the phone's own full-screen player instead (it fills the screen when turned sideways).
  const phoneTouch = window.matchMedia('(max-width: 767px) and (pointer: coarse)');

  async function openFullscreen(video: HTMLVideoElement) {
    // iPhone Safari only supports full screen on the video itself, via its own API
    const iosVideo = video as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
    if (!video.requestFullscreen && iosVideo.webkitEnterFullscreen) {
      iosVideo.webkitEnterFullscreen();
    } else {
      // no orientation lock: it opens centered at full width in portrait, and
      // turning the phone sideways fills the screen
      await video.requestFullscreen();
    }
    video.play().catch(() => {});
  }

  async function openModal() {
    const inline = inlineVideo.value;
    if (inline && phoneTouch.matches) {
      try {
        await openFullscreen(inline);
        return;
      } catch {
        /* full screen refused: fall back to the in-page view */
      }
    }
    inline?.pause();
    isModalOpen.value = true;
    modal.value?.showModal();
    await nextTick();
    // Pick up where the small player was so the expand feels continuous.
    if (modalVideo.value && inline) modalVideo.value.currentTime = inline.currentTime;
  }

  function closeModal() {
    modal.value?.close();
  }

  // Clicks on the backdrop land on the <dialog> itself; clicks on the frame don't.
  function onModalClick(event: MouseEvent) {
    if (event.target === modal.value) closeModal();
  }

  function onModalClose() {
    const inline = inlineVideo.value;
    if (inline && modalVideo.value) inline.currentTime = modalVideo.value.currentTime;
    isModalOpen.value = false; // unmounts the big video so it stops downloading/decoding
    if (inline && !reducedMotion) inline.play().catch(() => {});
  }
</script>

<style scoped>
  /* Opens from a point to a 10px line across, then down to full height.
     Clipped, not sized: the card is laid out once at full size and the clip
     reveals it, where animating width and height re-laid out the whole card
     (and its text) every frame, which stuttered on phones. The last frame
     clips 40px outside so the drop shadow shows. */
  @keyframes expand-dialog {
    0% {
      opacity: 0;
      clip-path: inset(50% 50% round 10px);
    }
    40% {
      opacity: 1;
      clip-path: inset(calc(50% - 5px) 0 round 10px);
    }
    100% {
      clip-path: inset(-40px round 10px);
    }
  }

  /* Main Card Frame (Outer Border) */
  .industrial-dialog-card {
    /* Size comes from the page (personal-projects.vue overrides on tablet/phone);
       the expand animation reads the same vars. */
    --card-w: var(--industrial-card-w, 620px);
    --card-h: var(--industrial-card-h, 780px);

    position: relative;
    width: var(--card-w);
    height: var(--card-h);
    background: #7a7a7a; /* Industrial Grey Base */
    border: 4px solid #555;
    border-top-color: #999;
    border-left-color: #999;
    border-bottom-color: #333;
    border-right-color: #333;
    border-radius: 10px;
    padding: 20px; /* Space for outer rivets/border thickness */
    box-shadow: 10px 10px 20px rgba(0, 0, 0, 0.5);
    display: flex;
    flex-direction: column;
    margin: 0 auto;
    /* cursor: pointer; removed */
    overflow: hidden;
    animation: expand-dialog 0.6s ease forwards;
  }

  /* Inner Frame Border (The frame holding the screen) */
  .inner-frame-border {
    position: relative;
    background: #666; /* Slightly darker/different grey */
    border: 3px solid #333;
    border-top-color: #999; /* Light top for raised effect */
    border-left-color: #999;
    border-bottom-color: #222; /* Dark bottom for shadow */
    border-right-color: #222;
    border-radius: 10px;
    padding: 15px; /* Space for inner rivets */
    box-shadow: 0 0 15px rgba(0, 0, 0, 0.5); /* Drop shadow onto outer frame */
    display: flex;
    flex-direction: column;
    flex: 1; /* Fill outer frame */
  }

  /* Screen Container (Blueprint Area) */
  .screen-container {
    background: #335aa9; /* Blueprint Blue */
    border: 4px solid #333; /* Dark base for recess */
    border-top-color: #222; /* Shadow from top frame */
    border-left-color: #222; /* Shadow from left frame */
    border-bottom-color: #888; /* Highlight on bottom edge */
    border-right-color: #888; /* Highlight on right edge */
    border-radius: 10px;
    padding: 2rem 1.5rem;
    display: flex;
    flex-direction: column;
    flex: 1; /* Fill inner frame */
    gap: 1rem;
    box-shadow: inset 4px 4px 10px rgba(0, 0, 0, 0.5), inset -1px -1px 2px rgba(255, 255, 255, 0.2); /* Recessed look */
    cursor: default; /* Content shouldn't look clickable unless buttons */
    position: relative; /* Context for grid pseudo */
    padding-bottom: 0; /* Let buttons sit at bottom */
  }

  /* Grid Pattern (Pseudo-element to not touch borders) */
  .screen-container::before {
    content: '';
    position: absolute;
    inset: 10px;
    bottom: 30px;

    /* Grid Lines: Increased opacity to 0.25 to stand out more */
    background-image: linear-gradient(rgba(255, 255, 255, 0.15) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.15) 1px, transparent 1px);
    background-size: 30px 30px; /* Bigger squares */

    /* Borders on all sides */
    border: 1px solid rgba(255, 255, 255, 0.4);

    pointer-events: none;
    z-index: 0;
  }

  /* Blueprint Grid Pattern removed */

  /* Typography */
  .dialog-header {
    margin-bottom: 0.5rem;
  }

  .dialog-title {
    color: #ffcc00; /* Amber/Orange title */
    font-family: 'Press Start 2P', monospace;
    font-size: 1.2rem;
    text-transform: uppercase;
    margin: 0;
    text-shadow: 4px 4px #000;
    letter-spacing: 1px;
  }

  .dialog-footer {
    margin-top: auto;
    display: flex;
    justify-content: space-around;
    gap: 1rem;
    padding-bottom: 10px; /* Space from bottom border */
    position: relative;
    z-index: 2; /* Above grid */
  }

  /* Content Styles */
  /* Shrink chain (min-height: 0 on each flex level) so a short card squeezes
     only the description, which scrolls; the demo and buttons keep full size. */
  .inner-frame-border,
  .screen-container {
    min-height: 0;
  }

  .dialog-content {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    flex: 1;
    min-height: 0;
  }

  .description-box {
    position: relative;
    display: flex;
    flex: 1;
    min-height: 0;
  }

  .description-text {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    line-height: 1.6;
    color: #fff;
    text-shadow: 1px 1px 3px #000;
    font-family: 'Press Start 2P', cursive, Arial, sans-serif;
  }

  /* Pixel scrollbar, riveted-metal colors (same build as DialogCard.vue's).
     Styling ::-webkit-scrollbar keeps it visible on macOS while it overflows.
     Its first 8px are a transparent gap off the text: spacing that exists only
     when the scrollbar does, so text that fits never re-wraps. */
  .description-text::-webkit-scrollbar {
    width: 20px;
  }
  .description-text::-webkit-scrollbar-track {
    background: linear-gradient(90deg, transparent 8px, #222 8px 10px, rgba(0, 0, 0, 0.35) 10px);
  }
  .description-text::-webkit-scrollbar-thumb {
    background: #7a7a7a padding-box;
    border: 2px solid #222;
    border-left: 10px solid transparent; /* gap + the track's dark edge show through */
    border-radius: 0;
    box-shadow:
      inset 2px 2px 0 #bbb,
      inset -2px -2px 0 #444;
  }
  .description-text::-webkit-scrollbar-thumb:hover {
    background: #999 padding-box;
  }
  @supports not selector(::-webkit-scrollbar) {
    .description-text {
      scrollbar-color: #7a7a7a rgba(0, 0, 0, 0.35);
    }
  }

  /* Touch screens: phones ignore the styled scrollbar and only flash their
     own while scrolling, so hide it and draw the same metal bar, always
     shown while the text overflows (the script keeps it in step). It sits
     in the same 20px strip: an 8px gap, then the track and thumb. */
  .scroll-rail {
    display: none;
  }
  @media (hover: none) {
    .description-text {
      scrollbar-width: none;
    }
    .description-text::-webkit-scrollbar {
      display: none;
    }
    .overflows .description-text {
      padding-right: 20px;
    }
    .scroll-rail {
      display: block;
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      width: 12px;
      background: linear-gradient(90deg, #222 2px, rgba(0, 0, 0, 0.35) 2px);
      pointer-events: none;
    }
    .scroll-thumb {
      margin-left: 2px;
      background: #7a7a7a;
      border: 2px solid #222;
      border-left: 0;
      box-shadow:
        inset 2px 2px 0 #bbb,
        inset -2px -2px 0 #444;
    }
  }

  .project-screenshot-container {
    flex: none;
    width: 100%;
    aspect-ratio: 16/9;
    background: #000;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.5);
    border: 2px solid #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    margin-inline: auto;
    z-index: 1;
  }

  .video-trigger {
    position: relative;
    display: block;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    background: none;
    cursor: zoom-in;
  }

  .project-video {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .video-expand-hint {
    position: absolute;
    right: 8px;
    bottom: 8px;
    padding: 6px 8px;
    font-family: 'Press Start 2P', monospace;
    font-size: 10px;
    color: #ffcc00;
    background: rgba(0, 0, 0, 0.75);
    border: 2px solid #ffcc00;
    text-shadow: 1px 1px 0 #000;
    opacity: 0;
    transition: opacity 0.2s ease;
    pointer-events: none;
  }

  .video-trigger:hover .video-expand-hint,
  .video-trigger:focus-visible .video-expand-hint {
    opacity: 1;
  }

  /* touch screens have no hover, so the hint always shows ("Tap to Expand") */
  .touch-only {
    display: none;
  }
  @media (hover: none) {
    .video-expand-hint {
      opacity: 1;
    }
    .touch-only {
      display: inline;
    }
  }

  .card-tabs {
    display: none;
  }

  /* Tablets (up to 1120px wide) and phones: Demo / Details tabs under the
     title. Demo shows the
     video just under the tabs; Details shows the description (scrolling) and
     the links. */
  @media (max-width: 1120px) {
    /* title, tabs and the open tab's content one even step apart (the
       screen's own 1rem gap), and the demo off the screen's bottom edge */
    .dialog-header {
      margin-bottom: 0;
    }

    .screen-container.show-demo {
      padding-bottom: 1.25rem;
    }

    /* Ghost tabs: just the label over one continuous bar, amber under the
       open tab (in the title's amber), grey under the other */
    .card-tabs {
      display: flex;
      position: relative;
      z-index: 2; /* above the grid */
    }

    .card-tab {
      flex: 1;
      padding: 0.6rem 0.5rem;
      font-family: 'Press Start 2P', monospace;
      font-size: 0.7rem;
      color: #9fb4dd;
      text-shadow: 2px 2px 0 #000;
      background: none;
      border: 0;
      border-bottom: 3px solid #8a8f99;
      cursor: pointer;
      transition:
        color 0.15s,
        border-color 0.15s;
    }

    .card-tab:hover {
      color: #d4e0f7;
      border-bottom-color: #b4b9c2;
    }

    .card-tab.active {
      color: #ffcc00;
      border-bottom-color: #ffcc00;
      cursor: default;
    }

    .card-tab:focus-visible {
      outline: 3px solid #fff;
      outline-offset: 2px;
    }

    .show-demo .description-box,
    .show-demo .dialog-footer,
    .show-details .project-screenshot-container {
      display: none;
    }

    /* the demo sizes from the height left in the card (a sideways tablet's
       card is wide and short), centered, never wider than the screen */
    .project-screenshot-container {
      flex: 1 1 0;
      min-height: 0;
      width: auto;
      max-width: 100%;
      align-self: center;
    }
  }

  /* Phones: thinner frame, the title on one line, the video edge to edge,
     and the links' "Live" for short. */
  @media (max-width: 767px) {
    .screen-container {
      container-type: inline-size;
    }

    /* sized so the longest name (17 characters, about 1em + 1px letter
       spacing each) fits the screen's width (important: over the
       small-screen sizes further down) */
    .dialog-title {
      white-space: nowrap;
      font-size: min(1.0625rem, calc((100cqi - 17px) / 17)) !important;
    }

    .wide-only {
      display: none;
    }

    .industrial-dialog-card {
      padding: 10px;
    }
    .inner-frame-border {
      padding: 10px;
    }
    .screen-container {
      padding: 1.25rem 0.75rem 0;
    }
    .project-screenshot-container {
      flex: none; /* back to its width-led height */
      max-width: none;
      width: calc(100% + 1.5rem);
      margin-inline: -0.75rem;
      border-inline: 0;
    }
  }

  /* a tab stop while it overflows, so arrow keys scroll it (Chrome does this
     for scroll boxes on its own, Safari doesn't) */
  .description-text:focus-visible {
    outline: 3px solid #ffcc00;
    outline-offset: 2px;
  }

  .video-trigger:focus-visible {
    outline: 3px solid #ffcc00;
    outline-offset: -3px;
  }

  /* Demo modal: same outer frame, rivets and caution tape as the card. */
  .demo-modal {
    width: min(1200px, 92vw);
    max-width: none;
    max-height: 92dvh;
    padding: 0;
    border: 0;
    background: transparent;
    overflow: visible;
  }

  .demo-modal::backdrop {
    background: rgba(0, 0, 0, 0.8);
  }

  .demo-modal[open] {
    animation: demo-modal-in 0.25s ease-out;
  }

  @keyframes demo-modal-in {
    from {
      opacity: 0;
      transform: scale(0.92);
    }
  }

  .demo-modal__frame {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 32px 24px 36px;
    background: #7a7a7a;
    border: 4px solid #555;
    border-top-color: #999;
    border-left-color: #999;
    border-bottom-color: #333;
    border-right-color: #333;
    border-radius: 10px;
    box-shadow: 10px 10px 20px rgba(0, 0, 0, 0.5);
  }

  .demo-modal__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }

  .industrial-btn.demo-modal__close {
    flex: 0 0 auto;
    padding: 10px 18px;
    font-size: 0.75rem;
  }

  .demo-modal__screen {
    background: #000;
    border: 4px solid #222;
    border-bottom-color: #888;
    border-right-color: #888;
    border-radius: 6px;
    box-shadow: inset 4px 4px 10px rgba(0, 0, 0, 0.5);
    overflow: hidden;
  }

  .demo-modal__video {
    display: block;
    width: 100%;
    max-height: calc(92dvh - 140px);
    object-fit: contain;
    background: #000;
  }

  /* animations off (Options > Config / the system setting) */
  .no-motion .demo-modal[open] {
    animation: none;
  }

  @media (max-width: 720px) {
    .demo-modal__frame {
      padding: 26px 12px 30px;
    }

    .demo-modal .dialog-title {
      font-size: 0.8rem;
    }
  }

  /* same text sizes as the shared dialog box (DialogCard.vue) on small
     screens: body 0.9rem / 0.85rem, title 125% of that */
  @media (max-width: 720px) {
    .description-text {
      font-size: 0.9rem;
    }

    .dialog-title {
      font-size: 1.125rem;
    }
  }
  @media (max-width: 480px) {
    .description-text {
      font-size: 0.85rem;
    }

    .dialog-title {
      font-size: 1.0625rem;
    }
  }

  .screenshot-placeholder {
    color: #fff;
  }

  /* Caution Tape Styles */
  .caution-tape {
    position: absolute;
    height: 20px;
    background: repeating-linear-gradient(45deg, #ffcc00, #ffcc00 10px, #000 10px, #000 20px);
    border: 1px solid #000;
    box-shadow: inset 0 0 2px rgba(0, 0, 0, 0.5);
    z-index: 2;
  }

  .caution-tape.bottom-center {
    bottom: 0px;
    left: 10%;
    right: 10%;
  }

  .caution-tape.top-center {
    top: 0px;
    left: 10%;
    right: 10%;
    height: 16px;
    border: 1px solid #000;
  }

  /* Rivet Styles */
  .rivet {
    position: absolute;
    width: 6px;
    height: 6px;
    background: radial-gradient(circle at 30% 30%, #cccccc, #4a4a4a);
    border-radius: 50%;
    box-shadow: 1px 1px 1px rgba(0, 0, 0, 0.8);
    z-index: 4;
    border: 1px solid #0000006a;
  }

  /* Outer Frame Rivets (Corners) */
  .rivet.outer.top-left {
    top: 6px;
    left: 6px;
  }
  .rivet.outer.top-right {
    top: 6px;
    right: 6px;
  }
  .rivet.outer.bottom-left {
    bottom: 6px;
    left: 6px;
  }
  .rivet.outer.bottom-right {
    bottom: 6px;
    right: 6px;
  }

  /* Inner Frame Rivets */
  .rivet.inner.left-1 {
    left: 4px;
    top: 10%;
  }
  .rivet.inner.left-2 {
    left: 4px;
    top: 30%;
  }
  .rivet.inner.left-3 {
    left: 4px;
    top: 50%;
  }
  .rivet.inner.left-4 {
    left: 4px;
    top: 70%;
  }
  .rivet.inner.left-5 {
    left: 4px;
    top: 90%;
  }

  .rivet.inner.right-1 {
    right: 4px;
    top: 10%;
  }
  .rivet.inner.right-2 {
    right: 4px;
    top: 30%;
  }
  .rivet.inner.right-3 {
    right: 4px;
    top: 50%;
  }
  .rivet.inner.right-4 {
    right: 4px;
    top: 70%;
  }
  .rivet.inner.right-5 {
    right: 4px;
    top: 90%;
  }

  /* Industrial Buttons */
  .industrial-btn {
    flex: 1;
    font-family: 'Press Start 2P', monospace;
    font-size: 1rem;
    padding: 10px 0;
    cursor: pointer;
    border: 2px solid #000;
    border-radius: 4px;
    text-transform: capitalize;
    box-shadow: inset 2px 2px 0px rgba(255, 255, 255, 0.3), inset -2px -2px 0px rgba(0, 0, 0, 0.3),
      2px 2px 5px rgba(0, 0, 0, 0.5);
    text-shadow: 1px 1px 0 #000;
    color: #fff;
    position: relative;
  }

  .industrial-btn:hover {
    filter: brightness(1.2);
    text-shadow: 2px 2px 0 #000;
  }

  .industrial-btn:active {
    transform: translate(2px, 2px);
    box-shadow: inset 2px 2px 5px rgba(0, 0, 0, 0.5);
    filter: brightness(0.9);
  }

  .industrial-btn.wood {
    background: #8b4513; /* SaddleBrown */
    background: linear-gradient(to bottom, #a0522d, #8b4513);
    border-color: #5c3317;
  }

  .industrial-btn.metal {
    background: #777;
    background: linear-gradient(to bottom, #999, #666);
    border-color: #444;
  }

  /* Button Rivets */
  .btn-rivet {
    position: absolute;
    width: 4px;
    height: 4px;
    background: radial-gradient(circle at 30% 30%, #ddd, #555);
    border-radius: 50%;
    box-shadow: 1px 1px 0 rgba(0, 0, 0, 0.5);
  }

  .btn-rivet.top-left {
    top: 4px;
    left: 4px;
  }
  .btn-rivet.top-right {
    top: 4px;
    right: 4px;
  }
  .btn-rivet.bottom-left {
    bottom: 4px;
    left: 4px;
  }
  .btn-rivet.bottom-right {
    bottom: 4px;
    right: 4px;
  }
</style>
