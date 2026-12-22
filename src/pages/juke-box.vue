<template>
  <div class="juke-box-page">
    <div class="back-button">
      <RetroButton sfx="back" @click="$router.push('./stage-select')">&lt; Back</RetroButton>
    </div>

    <JukeboxFrame>
      <div class="frame-content">
        <MegaManMonitor
          :current-video="currentVideo"
          @play-next="playNext"
          @play-prev="playPrev"
          @play="setAmbienceState(true)"
          @pause="setAmbienceState(false)"
        />
        <MegaManPlaylist :videos="videos" :current-video-id="currentVideo.id" @select-video="playVideo" />
      </div>

      <WireAssembly />

      <!-- each sprite beams down in the opening (a falling streak, then it forms) -->
      <span class="sprite sprite--mediaman" aria-hidden="true">
        <span class="sprite-beam beam-streak"></span>
        <!-- HEVC first for Safari, which plays the WebM but without its
             transparency (other browsers skip the QuickTime source) -->
        <video ref="mediamanVideo" loop muted playsinline>
          <source src="/mediaman_dancing.mov" type='video/quicktime; codecs="hvc1"' />
          <source src="/mediaman_dancing.webm" type="video/webm" />
        </video>
      </span>

      <span class="sprite sprite--yosh" aria-hidden="true">
        <span class="sprite-beam beam-streak"></span>
        <video ref="yoshxVideo" loop muted playsinline>
          <source src="/yoshx_nodding.mov" type='video/quicktime; codecs="hvc1"' />
          <source src="/yoshx_nodding.webm" type="video/webm" />
        </video>
      </span>
    </JukeboxFrame>
  </div>
</template>

<script setup>
  import { onBeforeUnmount, onMounted, ref } from 'vue';
  import RetroButton from '../components/shared/RetroButton.vue';
  import MegaManMonitor from '../components/jukebox/MegaManMonitor.vue';
  import MegaManPlaylist from '../components/jukebox/MegaManPlaylist.vue';
  import WireAssembly from '../components/jukebox/WireAssembly.vue';
  import JukeboxFrame from '../components/jukebox/JukeboxFrame.vue';
  import { unlock } from '../state/achievements';
  import { playSfx } from '../state/sfx';
  import { lessMotion } from '../state/settings';

  const videos = [
    { title: 'Lo-Fi Fantasy VI Fin: Beats from the World of Ruin', id: 'QBkJW-43-1k' },
    { title: 'Legend of LoFi: Beats from the Sacred Realm', id: 'WbIh_63IZu8' },
    { title: 'Lo-Fi Fantasy VII: Beats from the Streets of Midgar', id: 'UM8dvsGTMzg' },
    { title: 'Breath of LoFi III: Beats from Cedar Woods', id: 'UeGPZerwib4' },
    { title: 'Super Lofi-Vania IV : Beats from the Clock Tower', id: '2DVUhqmgqhI' },
    { title: 'Lo-Fi Fantasy Tactics: Beats from the Zodiac Brave', id: 'lnxKqQA6_qU' },
    { title: 'Blue Bomber LoFi: Beats from 20XX', id: 'QXrXy3LpzVQ' },
    { title: 'Lo-Fi Trigger: Beats from Between Timelines', id: '6KDtnf_Ai_k' },
    { title: 'Maverick Hunter LoFi: Beats from the Maverick Rebellion', id: 'jlhXMH1vQGQ' },
    { title: 'Lo-Fi Fantasy VI: Beats from the Opera House (Vol.3)', id: 'Y6a2HPi7w4E' },
    { title: 'Lo-Fi the Hedgehog: Beats from the Green Hills', id: '1D2k-uipzBI' },
    { title: 'Lo-Fi Trigger: Beats from 1000 A.D (Vol.1)', id: 'TXRoSN0pHkI' }
  ];

  const currentVideo = ref(videos[Math.floor(Math.random() * videos.length)]);
  const mediamanVideo = ref(null);
  const yoshxVideo = ref(null);

  // Yosh and Media Man beam down 120ms apart: one beam-in sound covers both,
  // as Yosh's beam lands (.sprite--yosh's --beam-at; at once with no motion)
  const BEAM_MS = 1300;
  let beamTimer;
  onMounted(() => (beamTimer = window.setTimeout(() => playSfx('beam-in'), lessMotion() ? 0 : BEAM_MS)));
  onBeforeUnmount(() => clearTimeout(beamTimer));

  // picking a track in the Data Logs
  function playVideo(video) {
    playSfx('beep');
    unlock('request-line');
    currentVideo.value = video;
  }

  function playNext() {
    unlock('next-track');
    const currentIndex = videos.findIndex((v) => v.id === currentVideo.value.id);
    const nextIndex = (currentIndex + 1) % videos.length;
    currentVideo.value = videos[nextIndex];
  }

  function playPrev() {
    unlock('next-track');
    const currentIndex = videos.findIndex((v) => v.id === currentVideo.value.id);
    const prevIndex = (currentIndex - 1 + videos.length) % videos.length;
    currentVideo.value = videos[prevIndex];
  }

  // Media Man and Yosh only move while the music plays
  function setAmbienceState(shouldPlay) {
    if (shouldPlay) unlock('drop-the-beat');
    const ambienceVideos = [mediamanVideo.value, yoshxVideo.value];
    ambienceVideos.forEach((video) => {
      if (video) {
        if (shouldPlay) video.play();
        else video.pause();
      }
    });
  }
</script>

<style scoped>
  .juke-box-page {
    min-height: 100dvh;
    background-color: #1a1b1b;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Press Start 2P', monospace;
    font-family: monospace;
    padding: 8rem;
    box-sizing: border-box;
    overflow: hidden;
    background-image:
      radial-gradient(circle at center, transparent 80%, #000 100%),
      linear-gradient(rgba(0, 200, 255, 0.07) 1px, transparent 1px),
      linear-gradient(90deg, rgba(2, 200, 255, 0.07) 1px, transparent 1px);
    background-size:
      100% 100%,
      40px 40px,
      40px 40px;
    background-position: center;
  }

  /* --- The opening: the Media Man Player 3000 powers on. The device rises
     into place, its label flickers on like a backlit LCD, the screen opens
     out from a line like a CRT, the now-playing text slides in, the volume
     LEDs light up one by one, the data logs print in row by row, and Yosh and Media Man beam down.
     About 1.6s, smooth. Fills are `backwards` only, so nothing stays held
     over the parts' own hover and active styles afterwards. --- */
  .juke-box-page :deep(.jukebox-assembly) {
    animation: device-rise 0.5s var(--ease-out) backwards;
  }

  .juke-box-page :deep(.frame-label) {
    animation: lcd-on 0.4s linear 0.4s backwards;
  }

  .juke-box-page :deep(.screen-inner) {
    animation: crt-on 0.4s var(--ease-out) 0.6s backwards;
  }

  /* the now-playing bar stays; its text slides in, label first */
  .juke-box-page :deep(.display-panel .label) {
    animation: print-in 0.35s var(--ease-out) 0.9s backwards;
  }

  .juke-box-page :deep(.display-panel .marquee-container) {
    animation: print-in 0.35s var(--ease-out) 0.98s backwards;
  }

  .juke-box-page :deep(.display-panel .time-display) {
    animation: print-in 0.35s var(--ease-out) 1.06s backwards;
  }

  .juke-box-page :deep(.vol-led) {
    animation: fade-in 0.1s linear calc(0.95s + var(--step) * 40ms) backwards;
  }

  .juke-box-page :deep(.log-item) {
    animation: print-in 0.35s var(--ease-out) calc(1s + var(--row) * 60ms) backwards;
  }

  /* Yosh and Media Man beam down, Mega Man X style, like Reflection Man on
     About: a streak of light falls onto the spot, then the sprite forms out
     of it as the streak narrows away */
  .sprite-beam {
    animation: beam 0.5s linear var(--beam-at) both;
  }

  .sprite video {
    transform-origin: bottom center;
    animation: materialize 0.4s var(--ease-out) calc(var(--beam-at) + 0.18s) backwards;
  }

  /* Yosh's beam in his reddish orange, Media Man's in X's blue */
  .sprite--yosh {
    --beam-at: 1.3s;
    --beam-color: rgba(255, 120, 60, 0.9);
    --beam-glow: rgba(255, 90, 30, 0.8);
  }

  .sprite--mediaman {
    --beam-at: 1.42s;
    --beam-color: rgba(120, 210, 255, 0.85);
    --beam-glow: rgba(80, 190, 255, 0.8);
  }

  @keyframes device-rise {
    from {
      opacity: 0;
      translate: 0 40px;
    }
  }

  @keyframes lcd-on {
    0% {
      opacity: 0;
    }
    30% {
      opacity: 0.8;
    }
    45% {
      opacity: 0.2;
    }
    100% {
      opacity: 1;
    }
  }

  @keyframes crt-on {
    0% {
      transform: scaleY(0.01);
      filter: brightness(3);
    }
    60% {
      transform: scaleY(1);
      filter: brightness(1.6);
    }
  }

  @keyframes fade-in {
    from {
      opacity: 0;
    }
  }

  @keyframes print-in {
    from {
      opacity: 0;
      translate: -24px 0;
    }
  }

  .back-button {
    position: absolute;
    bottom: var(--page-gutter);
    left: var(--page-gutter);
    z-index: 100;
  }

  .frame-content {
    position: relative;
    z-index: 10;
    display: grid;
    grid-template-columns: 2fr 1.2fr;
    gap: 20px;
    width: 100%;
    height: 100%;
    background: #000c18;
    border: 4px solid hsla(188, 23%, 39%, 0.497);
    border-radius: 12px;
    padding: 15px;
    box-shadow:
      inset 0 0 30px #000,
      0 0 0 2px #333310;
    box-sizing: border-box;
    overflow: hidden;
  }

  .sprite {
    --sprite-height: 200px;

    position: absolute;
    z-index: 15;
    pointer-events: none;
    filter: drop-shadow(0px 0px 10px rgba(0, 0, 0, 0.5));
  }

  .sprite video {
    display: block;
    width: auto;
    height: var(--sprite-height);
  }

  .sprite--mediaman {
    bottom: -19px;
    right: 0%;
    transform: translateX(22%);
  }

  .sprite--yosh {
    bottom: -10px;
    left: 0%;
    transform: translateX(-30%);
  }

  .sprite-beam {
    top: 5%;
    bottom: 4%;
    left: 50%;
    z-index: 1;
    width: 34%;
  }

  /* Stacked (tablet and below): the player fits the viewport. The frame fills
     the page, the screen keeps 16:9 on top, and the Data Logs panel takes the
     remaining height and scrolls inside (MegaManPlaylist.vue). The extra 40px on
     each side is the frame's outer ring (box-shadow in JukeboxFrame.vue), and
     the bottom also leaves room for the Back button under the frame. */
  @media (max-width: 1000px) {
    .juke-box-page {
      --frame-ring: 40px;

      height: 100dvh;
      min-height: 0;
      align-items: stretch;
      padding: calc(var(--page-gutter) + var(--frame-ring));
      padding-bottom: calc(var(--page-gutter) + var(--frame-ring) + 54px);
    }

    .jukebox-assembly {
      width: 100%;
    }

    .frame-content {
      display: flex;
      flex-direction: column;
    }

    @media (max-width: 767px) {
      .frame-content {
        gap: 12px;
        padding: 6px;
        border-width: 2px;
      }
    }

    .sprite {
      --sprite-height: 150px;
    }
  }

  /* Phones: Back at the top left like the other pages, and the thinner frame
     ring (JukeboxFrame.vue) sits inside the gutter so the player gets the width.
     The characters shrink and stand on the frame's bottom edge; the playlist
     leaves room under its last track for them (MegaManPlaylist.vue). */
  @media (max-width: 767px) {
    .juke-box-page {
      --frame-ring: 0px;

      /* top: under the Back button, leaving room for the 14px frame ring */
      padding: calc(var(--below-back) + 14px) var(--page-gutter) var(--page-gutter);
    }

    .back-button {
      top: var(--page-gutter);
      bottom: auto;
    }

    .sprite {
      --sprite-height: 96px;

      bottom: -8px;
    }

    .sprite--mediaman {
      transform: translateX(12%);
    }

    .sprite--yosh {
      transform: translateX(-16%);
    }
  }
</style>
