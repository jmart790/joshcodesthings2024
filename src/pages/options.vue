<template>
  <div class="options-page" :class="{ intro }">
    <div class="back-button">
      <RetroButton sfx="back" @click="$router.push('/')">&lt; Back</RetroButton>
    </div>

    <!-- A Mega Man X pause menu: chrome tabs over a slanted chrome-framed
         panel, styled after the home page title. L / R (or the arrow keys on
         the tabs) flip between them; the open tab lives in ?tab= -->
    <main class="options">
      <RetroTitle class="options-title">Options</RetroTitle>

      <div class="tab-bar">
        <button type="button" class="shoulder" style="--i: 0" aria-label="Previous tab" @click="step(-1)">L</button>
        <div
          class="tabs"
          role="tablist"
          aria-label="Options"
          @keydown="onTabKey"
        >
          <button
            v-for="(tab, index) in TABS"
            :id="`tab-${tab.id}`"
            :key="tab.id"
            ref="tabEls"
            type="button"
            role="tab"
            class="tab"
            :class="{ active: tab.id === active, jump: jumping.includes(index) }"
            :aria-selected="tab.id === active"
            :aria-controls="`panel-${tab.id}`"
            :tabindex="tab.id === active ? 0 : -1"
            :style="{ '--i': index + 1, '--slot': slots[index] }"
            @click="select(tab.id)"
          >
            <span>{{ tab.label }}</span>
          </button>
        </div>
        <button type="button" class="shoulder" :style="{ '--i': TABS.length + 1 }" aria-label="Next tab" @click="step(1)">R</button>
      </div>

      <div class="panel-frame">
        <section :id="`panel-${active}`" class="panel" role="tabpanel" :aria-labelledby="`tab-${active}`">
          <!-- each tab gets its own scroll box (so it opens at the top) with an
               always-visible energy bar scrollbar -->
          <Transition name="panel" mode="out-in">
            <RetroScroll :key="active">
              <component :is="TABS.find((tab) => tab.id === active)!.panel" />
            </RetroScroll>
          </Transition>
        </section>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
  import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
  import { useRoute, useRouter } from 'vue-router';
  import RetroButton from '../components/shared/RetroButton.vue';
  import RetroScroll from '../components/shared/RetroScroll.vue';
  import RetroTitle from '../components/shared/RetroTitle.vue';
  import { playSfx } from '../state/sfx';
  import ConfigPanel from '../components/options/ConfigPanel.vue';
  import TrophiesPanel from '../components/options/TrophiesPanel.vue';
  import ContactPanel from '../components/options/ContactPanel.vue';
  import ResumePanel from '../components/options/ResumePanel.vue';

  const TABS = [
    { id: 'config', label: 'Config', panel: ConfigPanel },
    { id: 'contact', label: 'Contact', panel: ContactPanel },
    { id: 'resume', label: 'Resume', panel: ResumePanel },
    { id: 'trophies', label: 'Trophies', panel: TrophiesPanel }
  ] as const;
  type TabId = (typeof TABS)[number]['id'];

  const route = useRoute();
  const router = useRouter();
  const tabEls = ref<HTMLButtonElement[]>([]);

  // While the page's opening plays, the Trophies energy bar waits for the
  // panel to appear before it refills (later tab switches refill right away)
  const INTRO_MS = 1000;
  const intro = ref(true);
  let introTimer = 0;
  onMounted(() => (introTimer = window.setTimeout(() => (intro.value = false), INTRO_MS)));
  onBeforeUnmount(() => clearTimeout(introTimer));

  const active = computed<TabId>(() => TABS.find((tab) => tab.id === route.query.tab)?.id ?? TABS[0].id);
  const select = (id: TabId) => {
    playSfx('cursor');
    router.replace({ query: { tab: id } });
  };

  // L / R and the arrow keys wrap around
  const step = (by: number) => {
    const index = TABS.findIndex((tab) => tab.id === active.value);
    const next = (index + by + TABS.length) % TABS.length;
    select(TABS[next].id);
    return next;
  };

  // Phones show the tabs as an endless carousel (see the styles): each tab
  // has a slot, 0 the open tab, -1 / 1 its half-showing neighbours, -2 / 2
  // waiting off screen. A step slides every tab one slot; first the tab
  // waiting on the far side hops (unseen) round to the side it slides in
  // from, so L / R keep turning the same way past the last tab.
  const N = TABS.length;
  const indexOf = (id: TabId) => TABS.findIndex((tab) => tab.id === id);
  // d wrapped into min .. min + N - 1
  const wrap = (d: number, min: number) => ((((d - min) % N) + N) % N) + min;
  const slotsFor = (id: TabId) => TABS.map((_, i) => wrap(i - indexOf(id), -1));
  const slots = ref(slotsFor(active.value));
  const jumping = ref<number[]>([]); // the hopping tab: no slide
  const frame = () => new Promise(requestAnimationFrame);
  let turning = Promise.resolve();
  watch(active, (id, old) => {
    turning = turning.then(async () => {
      const by = wrap(indexOf(id) - indexOf(old), -1);
      if (Math.abs(by) !== 1) return void (slots.value = slotsFor(id));
      const ready = slots.value.map((slot) => wrap(slot, by > 0 ? -1 : -2));
      jumping.value = ready.flatMap((slot, i) => (slot !== slots.value[i] ? [i] : []));
      slots.value = ready;
      await nextTick();
      await frame();
      await frame();
      jumping.value = [];
      slots.value = ready.map((slot) => slot - by);
    });
  });

  const onTabKey = (event: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    tabEls.value[step(by)]?.focus();
  };
</script>

<style scoped>
  .options-page {
    /* the home page title's palette */
    --chrome: linear-gradient(
      178deg,
      #81849d 1%,
      #9e9dbe 10%,
      #9ca1be 20%,
      #646b7c 30%,
      #8b90ad 40%,
      #3b404b 50%,
      #81849d 51%,
      #9e9dbe 55%,
      #9ca1be 60%,
      #646b7c 70%,
      #8b90ad 80%,
      #3b404b 90%
    );
    --joshcodes: linear-gradient(
      177deg,
      #235ba0 1%,
      #4170ac 14%,
      #6388ba 31%,
      #94adcf 39%,
      #bccede 47%,
      #a9bdd8 50%,
      #16529c 50%,
      #1a4f92 75%,
      #2a5d9f 100%
    );
    --gold-text: linear-gradient(180deg, #fef187 10%, #f1d22f 45%, #e39d03 55%, #f4d328 95%);
    --navy: #000119;
    --slant: 28px;

    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100dvh;
    padding: var(--page-gutter) var(--page-gutter) calc(var(--page-gutter) + 4rem);
    box-sizing: border-box;
  }

  .back-button {
    position: absolute;
    bottom: var(--page-gutter);
    left: var(--page-gutter);
    z-index: 100;
  }

  .options {
    width: min(960px, 100%);
  }

  .options-title {
    margin: 0 0 1rem var(--slant);
  }

  /* --- tabs: slanted chrome plates; the open one fills like the title --- */
  .tab-bar {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-bottom: 0.75rem;
  }

  .tabs {
    display: flex;
    flex: 1;
    gap: 0.5rem;
    min-width: 0;
  }

  /* Stepped intros fill backwards, not both: WebKit can stop a stepped
     animation one step short of its end (its delay plus duration rounds just
     under), and a forwards fill then holds that step, leaving the last tabs
     4px high on iPhone. Without it they rest at their own style. */
  .tab,
  .shoulder {
    animation: drop-in 0.2s steps(4) calc(0.3s + var(--i) * 60ms) backwards;
  }

  .tab {
    --tab-slant: 14px;
    --tab-shape: polygon(var(--tab-slant) 0, 100% 0, calc(100% - var(--tab-slant)) 100%, 0 100%);

    flex: 1;
    min-width: 0;
    padding: 3px;
    border: 0;
    background: var(--chrome);
    clip-path: var(--tab-shape);
    cursor: pointer;
  }

  .tab span {
    display: block;
    padding: 0.8rem var(--tab-slant);
    background: linear-gradient(#0b1647, var(--navy) 80%);
    clip-path: var(--tab-shape);
    font: 13px/1 'Press Start 2P', monospace;
    text-transform: uppercase;
    color: #7f93b8;
    transition: color 0.15s;
  }

  .tab.active span {
    background: var(--joshcodes);
    color: #fef187;
    text-shadow:
      1px 1px 0 var(--navy),
      -1px -1px 0 var(--navy),
      2px 2px 0 var(--navy);
  }

  @media (hover: hover) {
    .tab:not(.active):hover span {
      color: #fff;
    }
  }

  .tab:focus-visible {
    outline: none;
    background: #ffcc00;
  }

  /* SNES style shoulder buttons */
  .shoulder {
    flex: none;
    width: 2.5rem;
    height: 2rem;
    padding: 0;
    border: 3px solid;
    border-color: #ffe98a #a87400 #a87400 #ffe98a;
    border-radius: 0.9rem 0.9rem 0.3rem 0.3rem;
    background: var(--navy);
    font: 11px/1 'Press Start 2P', monospace;
    color: #fef187;
    cursor: pointer;
  }

  .shoulder:hover,
  .shoulder:focus-visible {
    outline: none;
    background: #18205a;
  }

  /* --- the panel: a slanted chrome frame around a dark screen --- */
  .panel-frame {
    animation: frame-open 0.3s steps(6) backwards;
    padding: 4px;
    background: var(--chrome);
    clip-path: polygon(var(--slant) 0, 100% 0, calc(100% - var(--slant)) 100%, 0 100%);
    filter: drop-shadow(0 0 1.2rem #1660f37c);
  }

  .panel {
    /* RetroScroll's padding and scrollbar spot: the bar sits inside the
       right edge's slant, in the content's right padding */
    --scroll-padding: 1.5rem calc(var(--slant) + 1.5rem);
    --track-right: calc(var(--slant) + 4px);

    /* the Trophies energy bar's refill delay (TrophiesPanel.vue) */
    --refill-delay: 0.15s;

    height: min(600px, 100dvh - 17rem);
    min-height: 320px;
    box-sizing: border-box;
    background:
      repeating-linear-gradient(transparent 0 3px, rgba(0, 0, 0, 0.18) 3px 4px),
      linear-gradient(#0b1647, var(--navy) 70%);
    clip-path: polygon(var(--slant) 0, 100% 0, calc(100% - var(--slant)) 100%, 0 100%);
    color: #fff;
    font-family: 'Saira', sans-serif;
  }

  .intro .panel {
    --refill-delay: 0.6s;
  }

  /* the screen is dark as soon as the frame opens; its content flickers on
     after (intro only: tab switches use the panel transition below) */
  .intro .retro-scroll {
    animation: content-in 0.15s steps(3) 0.5s backwards;
  }

  /* --- the opening: a pause menu booting up. The frame opens out from a
     line, the title slides in (RetroTitle.vue), the tabs drop in one by one, then the
     screen flickers on. Stepped, not eased, for the 16-bit feel. --- */
  @keyframes frame-open {
    from {
      transform: scaleY(0.02);
    }
  }

  @keyframes drop-in {
    from {
      opacity: 0;
      transform: translateY(-16px);
    }
  }

  @keyframes content-in {
    from {
      opacity: 0;
    }
  }

  .panel-enter-active,
  .panel-leave-active {
    transition: opacity 0.15s steps(3);
  }

  .panel-enter-from,
  .panel-leave-to {
    opacity: 0;
  }

  /* phones: Back at the top left like the other pages, a tighter slant */
  @media (max-width: 767px) {
    .options-page {
      --slant: 14px;

      align-items: flex-start;
      padding-top: var(--below-back);
      padding-bottom: var(--page-gutter);
    }

    .back-button {
      position: fixed;
      top: var(--page-gutter);
      bottom: auto;
    }

    .options-title {
      /* phones: no room for the big title; it stays as the page's <h1> for
         screen readers (same as App.vue's .visually-hidden) */
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    /* the tabs sit under the panel, in thumb reach; tight gaps around the
       shoulder buttons */
    .options {
      display: flex;
      flex-direction: column;
    }

    .tab-bar {
      order: 1;
      gap: 0.3rem;
      margin: 0.75rem 0 0;
    }

    /* An endless carousel: the open tab in the middle, its neighbors half
       showing on either side (wrapping round past the ends) and fading out
       toward L and R. Each tab takes half the strip (50cqi, its 2px margins
       included) and slides to its --slot (the script): 0 centered, -1 / 1
       the neighbors, -2 / 2 off screen. Tap a neighbor, or L / R, to turn. */
    .tabs {
      container-type: inline-size;
      gap: 0;
      overflow: hidden;
      mask-image: linear-gradient(90deg, transparent, #000 30%, #000 70%, transparent);
    }

    .tab {
      --tab-slant: 8px;

      flex: 0 0 calc(50cqi - 4px);
      margin-inline: 2px;
      /* from its place in the row (--i is its index + 1) to its slot */
      translate: calc((var(--slot) + 1.5 - var(--i)) * 50cqi) 0;
      transition: translate 0.3s var(--ease-out);
    }

    .tab.jump {
      transition: none;
    }

    .tab span {
      padding: 0.7rem 0;
      font-size: 11px;
      text-align: center;
    }

    .shoulder {
      width: 1.75rem;
      height: 1.75rem;
      font-size: 10px;
    }

    .panel {
      --scroll-padding: 1rem calc(var(--slant) + 1rem) 1rem calc(var(--slant) + 0.75rem);
      --track-right: calc(var(--slant) + 2px);

      /* the rest of the screen under the tabs (the title is hidden here) */
      height: calc(100dvh - 8.5rem);
    }
  }
</style>
