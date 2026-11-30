<template>
  <div class="trophies">
    <!-- completion: a percentage, a segmented energy bar and each tier's count -->
    <header class="progress">
      <div class="percent">{{ percent }}%</div>
      <div class="progress-detail">
        <span class="count">{{ earned.length }} / {{ ACHIEVEMENTS.length }} trophies</span>
        <div
          class="energy"
          role="progressbar"
          aria-label="Trophies earned"
          :aria-valuenow="earned.length"
          aria-valuemin="0"
          :aria-valuemax="ACHIEVEMENTS.length"
        >
          <div class="energy-fill" :style="{ width: `${percent}%` }"></div>
        </div>
        <ul class="tiers">
          <li v-for="tier in TIERS" :key="tier">
            <span class="tier-cup"><TrophyCup :tier="tier" /></span>
            <span class="visually-hidden">{{ tier }}:</span>
            {{ tierCount(tier) }}
          </li>
        </ul>
      </div>
    </header>

    <ul class="list">
      <li v-for="trophy in ACHIEVEMENTS" :key="trophy.id" class="card" :class="{ locked: !unlocked[trophy.id] }">
        <span class="cup"><TrophyCup :tier="trophy.tier" :locked="!unlocked[trophy.id]" /></span>
        <div class="card-text">
          <!-- locked trophies show their name as a hint; how to earn one stays
               starred out -->
          <template v-if="unlocked[trophy.id]">
            <strong class="card-title">{{ trophy.title }}</strong>
            <span class="card-desc">{{ trophy.description }}</span>
            <span class="card-date">Unlocked {{ formatDate(unlocked[trophy.id]!) }}</span>
          </template>
          <template v-else>
            <strong class="card-title">{{ trophy.title }}</strong>
            <span class="card-desc" aria-hidden="true">{{ starred(trophy.description) }}</span>
            <span class="card-date">Locked</span>
          </template>
          <span class="visually-hidden">, {{ trophy.tier }}</span>
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
  import { computed } from 'vue';
  import TrophyCup from '../shared/TrophyCup.vue';
  import { ACHIEVEMENTS, unlocked, type Tier } from '../../state/achievements';

  const TIERS: Tier[] = ['bronze', 'silver', 'gold', 'platinum'];

  const earned = computed(() => ACHIEVEMENTS.filter((a) => unlocked.value[a.id]));
  const percent = computed(() => Math.floor((earned.value.length / ACHIEVEMENTS.length) * 100));
  const tierCount = (tier: Tier) => {
    const all = ACHIEVEMENTS.filter((a) => a.tier === tier);
    return `${all.filter((a) => unlocked.value[a.id]).length}/${all.length}`;
  };

  const starred = (text: string) => text.replace(/\S/g, '*');

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
</script>

<style scoped>
  .progress {
    display: flex;
    align-items: center;
    gap: 1.25rem;
    margin-bottom: 1.5rem;
  }

  .percent {
    flex: none;
    font: italic 900 3.25rem/1 'Saira', sans-serif;
    background: var(--gold-text);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: drop-shadow(2px 2px 0 var(--navy));
  }

  .progress-detail {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 0.5rem;
    min-width: 0;
  }

  .count {
    font: 10px/1 'Press Start 2P', monospace;
    text-transform: uppercase;
    color: #b9c6e6;
  }

  /* a Mega Man style energy bar: chrome case, segmented fill */
  .energy {
    height: 16px;
    padding: 3px;
    box-sizing: border-box;
    background: var(--chrome);
    clip-path: polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%);
  }

  .energy-fill {
    height: 100%;
    background:
      repeating-linear-gradient(90deg, transparent 0 8px, rgba(0, 0, 0, 0.35) 8px 10px),
      linear-gradient(#fef187, #f1d22f 45%, #e39d03 55%, #b88600);
    transition: width 0.4s steps(8);
    /* refills from empty each time the tab opens, like a Mega Man energy
       refill; the delay waits for the Options page's opening */
    animation: refill 0.5s steps(8) var(--refill-delay, 0s) both;
  }

  @keyframes refill {
    from {
      width: 0;
    }
  }

  .tiers {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem 1.25rem;
    margin: 0;
    padding: 0;
    list-style: none;
    font: 10px/1 'Press Start 2P', monospace;
    color: #fff;
  }

  .tiers li {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  .tier-cup {
    width: 16px;
    height: 16px;
  }

  .list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.75rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .card {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.6rem 0.75rem;
    background: rgba(35, 91, 160, 0.22);
    border-left: 3px solid #6388ba;
  }

  .card.locked {
    background: rgba(0, 0, 0, 0.25);
    border-left-color: #2a3150;
  }

  .cup {
    flex: none;
    width: 36px;
    height: 36px;
    padding: 4px;
    box-sizing: border-box;
    transform: skewX(-15deg);
    background: var(--navy);
    border: 2px solid #3b404b;
  }

  .cup :deep(svg) {
    transform: skewX(15deg);
  }

  .card-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    font-style: italic;
  }

  .card-title {
    font-size: 15px;
    font-weight: 900;
    line-height: 1.15;
    background: var(--gold-text);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: drop-shadow(1px 1px 0 var(--navy));
  }

  .locked .card-title {
    background: none;
    color: #7f93b8;
  }

  .card-desc {
    font-size: 13px;
    font-weight: 600;
    line-height: 1.25;
    color: #fff;
  }

  .locked .card-desc {
    color: #9aa6c4;
  }

  .card-date {
    font-size: 11px;
    font-weight: 600;
    color: #6388ba;
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (max-width: 767px) {
    .progress {
      gap: 0.75rem;
    }

    .percent {
      font-size: 2.25rem;
    }


    .list {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
